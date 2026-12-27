import { authorize,boundedBody,BuilderError,failure,privateHeaders } from '@/features/builder/http';
import { mergeFields,missingFields,fieldsFrom } from '@/features/builder/model';
import { getOwnedSite } from '@/features/sites/server';
import { createClient } from '@/lib/supabase/server';
import type { SiteDatabase } from '@/features/sites/types';
import { validatePage } from '@/page-engine/document';
import { databaseError } from '@/features/sites/validation';
import { revalidatePath } from 'next/cache';
export const dynamic='force-dynamic';
export async function PUT(request:Request) {
  try{
    await authorize(true);
    if(request.headers.get('content-type')!=='application/json')throw new BuilderError(415,'Wymagany dokument JSON.');
    let body;try{body=JSON.parse(new TextDecoder().decode(await boundedBody(request,65536)));}catch(e){if(e instanceof BuilderError)throw e;throw new BuilderError(422,'Nieprawidłowy dokument.');}
    if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).sort().join(',')!=='fields,revision'||!Number.isSafeInteger(body.revision)||body.revision<0)throw new BuilderError(422,'Nieprawidłowy formularz.');
    const owned=await getOwnedSite();
    if(body.revision!==(owned?.draft.revision??0))throw new BuilderError(409,'Istnieje nowsza wersja. Twoje zmiany pozostają w formularzu. Otwórz aktualną wersję w nowej karcie i porównaj dane.');
    let payload;try{payload=mergeFields(owned?.draft.payload??{},body.fields);}catch(e){throw new BuilderError(422,e instanceof Error?e.message:'Sprawdź dane.');}
    if(!validatePage(payload,'draft').ok)throw new BuilderError(422,'Nieprawidłowy dokument.');
    const client=await createClient<SiteDatabase>({useSession:true});
    const {data,error}=await client.rpc('builder_save',{p_expected_revision:body.revision,p_payload:payload});databaseError(error);if(!data)throw new BuilderError(503,'Nie zapisano danych.');
    revalidatePath('/app','layout'); revalidatePath('/app/miniatura');revalidatePath('/app/podglad');
    return Response.json({revision:data.draft.revision,fields:fieldsFrom(payload),missing:missingFields(payload)},{headers:privateHeaders});
  }catch(e){return failure(e);}
}
