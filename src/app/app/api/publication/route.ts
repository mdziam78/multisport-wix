import { authorize,boundedBody,BuilderError,failure,privateHeaders } from '@/features/builder/http';
import { publicationCommand,publicationStatus } from '@/features/publish/server';
import { restorePublication } from '@/features/sites/server';
import { getOwnedSite } from '@/features/sites/server';
import { uuid } from '@/features/sites/validation';
import { revalidatePath } from 'next/cache';
export const dynamic='force-dynamic';
export async function GET(){try{await authorize();return Response.json(await publicationStatus(),{headers:privateHeaders});}catch(e){return failure(e);}}
export async function POST(request:Request){
  try{
    await authorize(true);
    if(request.headers.get('content-type')!=='application/json')throw new BuilderError(415,'Wymagany JSON.');
    let b;try{b=JSON.parse(new TextDecoder().decode(await boundedBody(request,4096)));}catch{throw new BuilderError(422,'Nieprawidłowe dane.');}
    if(!b||typeof b!=='object'||Array.isArray(b)||Object.keys(b).some(k=>!['op','epoch','revision','licenseVersion','requestId','variant','slug','publicationId'].includes(k))||!['reserve','publish','withdraw','variant','restore'].includes(b.op)||!['free','pro'].includes(b.variant)||['epoch','revision','licenseVersion'].some(k=>!Number.isSafeInteger(b[k])||b[k]<0)||!(b.slug===undefined||typeof b.slug==='string'&&b.slug.length<=120))throw new BuilderError(422,'Nieprawidłowa operacja.');
    uuid(b.requestId);if(b.publicationId!==null)uuid(b.publicationId);
    if(b.op==='restore'){
      if(!b.publicationId)throw new BuilderError(422,'Wybierz wersję.');
      const owned=await getOwnedSite();if(!owned)throw new BuilderError(404,'Nie masz strony.');
      await restorePublication(owned.site.id,b.publicationId,b.revision);
    }else await publicationCommand(b);
    revalidatePath('/app','layout');revalidatePath('/app/podglad');revalidatePath('/app/miniatura');
    return Response.json({status:await publicationStatus()},{headers:privateHeaders});
  }catch(e){return failure(e);}
}
