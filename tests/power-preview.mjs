import nextEnv from '@next/env';
import {createClient} from '@supabase/supabase-js';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {runPowerApi} from './power-api.mjs';
nextEnv.loadEnvConfig(process.cwd());
const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if(url!=='https://mqghzirkukunddwlktig.supabase.co'||!key?.startsWith('sb_publishable_')||!process.argv.includes('--credentials-stdin')) throw new Error('Use the native test dialog for the dedicated PREVIEW project. Never send passwords to chat.');
const startedAt=new Date().toISOString(),clients=[];let stage='login',report;
function client(){return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{fetch:(input,init)=>fetch(input,{...init,cache:'no-store'})}});}
try {
  const credentials=JSON.parse(readFileSync(0,'utf8'));
  if(credentials.consent!==true||credentials.accounts?.length!==2) throw new Error('Test cancelled');
  for(const entry of credentials.accounts) {
    const sdk=client();const result=await sdk.auth.signInWithPassword({email:entry.email,password:entry.password});entry.password='';
    if(result.error||!result.data.user?.email_confirmed_at||result.data.user.is_anonymous) throw new Error('Normal Auth login failed');clients.push(sdk);
  }
  stage='appearance-api';const count=await runPowerApi(clients[0],clients[1],client());
  report={contract:'MS-04-01',status:'passed',environment:'hosted PREVIEW Supabase, ordinary A/B/anon API; no hosted browser claim',startedAt,finishedAt:new Date().toISOString(),count};
} catch {
  report={contract:'MS-04-01',status:'failed',stage,environment:'hosted PREVIEW Supabase',startedAt,finishedAt:new Date().toISOString(),message:'POWER hosted test failed; no credentials, response or assertion diff logged.'};process.exitCode=1;
} finally {
  for(const sdk of clients) await sdk.auth.signOut({scope:'local'});
  mkdirSync('.cloudflare',{recursive:true});writeFileSync('.cloudflare/power-preview-result.json',JSON.stringify(report,null,2));
  console.log(`POWER hosted test ${report.status}. Safe summary: .cloudflare/power-preview-result.json`);
}
