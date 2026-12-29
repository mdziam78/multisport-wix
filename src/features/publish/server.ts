import 'server-only';
import { createClient as anonymousClient } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import { getSupabaseConfig } from '@/lib/supabase/config';
import { requireIdentity } from '@/features/auth/identity';
import { databaseError } from '@/features/sites/validation';
import type { SiteDatabase } from '@/features/sites/types';
import { BuilderError } from '@/features/builder/http';
import { validSlug, campaignConfig } from './model';
import type { PublicationCommand } from './types';

export function publicClient() {
  const {url,publishableKey}=getSupabaseConfig();
  return anonymousClient<SiteDatabase>(url,publishableKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{fetch:(input,init)=>fetch(input,{...init,cache:'no-store'})}});
}
export async function publicationStatus() {
  await requireIdentity();
  const client=await createClient<SiteDatabase>({readOnly:true,useSession:true});
  const {data,error}=await client.rpc('publication_status');databaseError(error);return data;
}
export async function publicationCommand(command:PublicationCommand) {
  const client=await createClient<SiteDatabase>({useSession:true});
  const {data,error}=await client.rpc('publication_command',{p_op:command.op,p_expected_state:command.epoch,p_expected_revision:command.revision,p_expected_license:command.licenseVersion,p_request:command.requestId,p_variant:command.variant,...(command.slug!==undefined?{p_slug:command.slug}:{}),p_expected_publication:command.publicationId});
  databaseError(error);
  if(!data)throw new BuilderError(503,'Nie wykonano operacji publikacji.');
  if('error' in data){
    const messages:Record<string,string>={rate_limit:'Limit: 10 prób rezerwacji na minutę.',invalid_slug:'Sprawdź nazwę adresu: 3–40 znaków, małe litery, cyfry i pojedyncze myślniki.',slug_locked:'Slug jest niezmienny po pierwszej publikacji.',slug_taken:'Ten adres jest już zarezerwowany.'};
    throw new BuilderError(data.error==='rate_limit'?429:data.error==='invalid_slug'?422:409,messages[data.error]??'Nie zarezerwowano adresu.');
  }
  return data;
}
export async function resolvePublication(slug:string) {
  if(!validSlug(slug))return null;
  const {data,error}=await publicClient().rpc('publication_resolve',{p_slug:slug});
  if(error)throw new BuilderError(503,'Publikacja jest teraz niedostępna.');
  return data;
}
export async function activeCampaign(slug:string) {
  try{
    const {data,error}=await publicClient().rpc('publication_campaign',{p_slug:slug});
    if(error){console.error('MS-07-01 campaign source unavailable');return null;}
    if(data&&!campaignConfig(data)){console.error('MS-07-01 invalid campaign configuration');return null;}
    return data&&campaignConfig(data)?data:null;
  }catch{console.error('MS-07-01 campaign source unavailable');return null;}
}
