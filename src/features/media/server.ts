import 'server-only';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { createClient } from '@/lib/supabase/server';
import type { SiteDatabase, Json, OwnerMedia } from '@/features/sites/types';
import { databaseError } from '@/features/sites/validation';
import { BuilderError } from '@/features/builder/http';
import { staticMedia, type MediaResolver } from '@/page-engine/renderer';
export async function mediaRuntime() {
  const { env }=await getCloudflareContext({async:true});
  if (!env.OWNER_MEDIA) throw new BuilderError(503,'Magazyn zdjęć jest niedostępny.');
  const capability=process.env.MEDIA_CAPABILITY || env.MEDIA_CAPABILITY;
  if (!capability) throw new BuilderError(503,'Zapis zdjęć jest niedostępny.');
  return {bucket:env.OWNER_MEDIA,capability};
}
export async function listMedia() {
  const client=await createClient<SiteDatabase>({readOnly:true,useSession:true});
  const {data,error}=await client.rpc('media_list'); databaseError(error); return data??[];
}
export async function mutateMedia(capability:string, op:string, id?:string, meta?:Json) {
  const client=await createClient<SiteDatabase>({useSession:true,mediaCapability:capability});
  const {data,error}=await client.rpc('media_mutate',{p_op:op,...(id?{p_id:id}:{}),...(meta?{p_meta:meta}:{})});
  if(error&&process.env.CI==='true')console.error('MS-05-01 media RPC '+op+' code '+(/^[A-Z0-9]{5}$/.test(error.code)?error.code:'unknown')+(['query returned more than one row','more than one row returned by a subquery used as an expression','ON CONFLICT DO UPDATE command cannot affect row a second time'].includes(error.message)?' '+error.message:''));
  if(error?.code==='P0001') throw new BuilderError(429,'Limit: 10 prób na minutę oraz 20 plików / 100 MiB. Usuń nieużywane pliki lub spróbuj później.');
  if(error?.code==='P0002') throw new BuilderError(404,'Nie znaleziono pliku.');
  if(error?.code==='23514' && op==='delete') throw new BuilderError(409,'Plik jest używany w drafcie lub historii publikacji i nie może zostać usunięty.');
  databaseError(error); if(!data) throw new BuilderError(503,'Nie zapisano pliku.'); return data;
}
export async function removeMedia(id:string) {
  const {bucket,capability}=await mediaRuntime();
  const item=await mutateMedia(capability,'delete',id);
  await bucket.delete(item.object_key);
  await mutateMedia(capability,'forget',id);
}
export function ownerResolver(media:OwnerMedia[]):MediaResolver {
  const ready=new Map(media.filter(m=>m.state==='ready').map(m=>['media:'+m.id,m]));
  return id=> { if(id==='demo-gym-v1') return staticMedia(id); const m=ready.get(id); if(!m?.width||!m.height) throw new BuilderError(503,'Nie udało się odczytać zdjęcia.'); return {src:'/app/api/media/'+m.id,width:m.width,height:m.height}; };
}
