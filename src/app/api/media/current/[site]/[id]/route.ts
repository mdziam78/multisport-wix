import { createClient } from '@supabase/supabase-js';
import { getSupabaseConfig } from '@/lib/supabase/config';
import type { SiteDatabase } from '@/features/sites/types';
import { uuid } from '@/features/sites/validation';
import { mediaRuntime } from '@/features/media/server';
import { BuilderError,failure,privateHeaders } from '@/features/builder/http';
export const dynamic='force-dynamic';
export async function GET(_request:Request,{params}:{params:Promise<{site:string;id:string}>}) {
  try {
    const {site,id}=await params;uuid(site);uuid(id);
    const {url,publishableKey}=getSupabaseConfig();
    const client=createClient<SiteDatabase>(url,publishableKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{fetch:(input,init)=>fetch(input,{...init,cache:'no-store'})}});
    const {data:item,error}=await client.rpc('media_current',{p_site_id:site,p_id:id});
    if(error)throw new BuilderError(503,'Źródło mediów jest teraz niedostępne.');
    if(!item)throw new BuilderError(404,'Nie znaleziono pliku aktualnej publikacji.');
    const {bucket}=await mediaRuntime();const object=await bucket.get(item.object_key);if(!object)throw new BuilderError(503,'Plik niedostępny.');
    return new Response(object.body,{headers:{...privateHeaders,'Content-Type':item.mime!,'Content-Security-Policy':"default-src 'none'; sandbox",'Content-Length':String(object.size)}});
  }catch(e){return failure(e);}
}
