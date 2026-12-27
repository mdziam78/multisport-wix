import {execFileSync,spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import assert from 'node:assert/strict';
import {createClient} from '@supabase/supabase-js';
import {runDashboardBrowser} from './dashboard-browser.mjs';
import {runPowerBrowser} from './power-browser.mjs';
import {runPowerApi} from './power-api.mjs';
import {runBalanceBrowser} from './balance-browser.mjs';
import {runEliteBrowser} from './elite-browser.mjs';
import {runBuilderBrowser} from './builder-browser.mjs';
import {randomBytes,createHash} from 'node:crypto';

// Dedicated clean CLI stack only. Never load .env.local or hosted passwords.
const status=JSON.parse(execFileSync('npx',['--yes','supabase@3.1.0','status','-o','json'],{encoding:'utf8',stdio:['ignore','pipe','pipe']}));
const key=status.PUBLISHABLE_KEY??status.ANON_KEY??status.publishable_key??status.anon_key??status.api?.publishable_key??status.api?.anon_key;
assert.ok(key,'Missing isolated publishable key');
const url='http://127.0.0.1:54321', origin='http://localhost:3000';
async function identity(label) {
  const jar=new Map();
  const sdk=createClient(url,key,{auth:{flowType:'pkce',persistSession:true,autoRefreshToken:false,detectSessionInUrl:false,storage:{getItem:k=>jar.get(k)??null,setItem:(k,v)=>jar.set(k,v),removeItem:k=>jar.delete(k)}}});
  const email=`dashboard-${label}-${crypto.randomUUID()}@example.test`, password=`Dashboard-${crypto.randomUUID()}!`;
  const signup=await sdk.auth.signUp({email,password,options:{emailRedirectTo:origin+'/auth/confirm'}});
  assert.ok(!signup.error,'Dashboard isolated signup failed'); assert.equal(signup.data.session,null);
  let html;
  for(let i=0;i<45;i++) {
    const messages=await (await fetch('http://127.0.0.1:54324/api/v1/messages')).json();
    const message=messages.messages?.find(m=>m.To?.some(t=>t.Address===email));
    if(message) {html=(await (await fetch(`http://127.0.0.1:54324/api/v1/message/${message.ID}`)).json()).HTML;break;}
    await delay(1000);
  }
  assert.ok(html,'Dashboard real confirmation email was not delivered');
  const link=[...html.matchAll(/href="([^"]+)"/g)].map(m=>new URL(m[1].replaceAll('&amp;','&'))).find(u=>u.origin===url&&u.pathname==='/auth/v1/verify'&&u.searchParams.get('type')==='signup');
  assert.ok(link,'Dashboard missing confirmation link');
  const verified=await fetch(link,{redirect:'manual'}), destination=new URL(verified.headers.get('location'));
  assert.equal(destination.origin,origin);
  const code=destination.searchParams.get('code'); assert.ok(code);
  const exchanged=await sdk.auth.exchangeCodeForSession(code); assert.ok(!exchanged.error,'Dashboard PKCE exchange failed');
  assert.ok((await sdk.auth.getUser()).data.user?.email_confirmed_at); return sdk;
}
const capability=randomBytes(32).toString('base64url');
const digest=createHash('sha256').update(capability).digest('hex');
// Test infrastructure setup only; tenant isolation is proved with ordinary
// confirmed sessions below, never the setup connection.
execFileSync('docker',['exec','-i','supabase_db_multisport-wix-sites','psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1'],{input:`insert into site_data.media_capability(token_hash) values('${digest}');`,stdio:['pipe','ignore','pipe']});
const env={...process.env,NEXT_PUBLIC_SUPABASE_URL:url,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:key,MEDIA_CAPABILITY:capability};delete env.APP_ENV;
execFileSync('npm',['run','build'],{stdio:'inherit',env});
const server=spawn('npm',['run','start','--','--hostname','127.0.0.1','--port','3000'],{stdio:['ignore','ignore','pipe'],env,detached:true});
server.stderr.on('data',chunk=>{for(const line of String(chunk).split('\n'))if(/^MS-05-01 media RPC (reserve|finish|delete|forget) code [A-Z0-9]{5}(?: query returned more than one row| more than one row returned by a subquery used as an expression| ON CONFLICT DO UPDATE command cannot affect row a second time)?$/.test(line))console.log(line);});
try {
  let ready=false;
  for(let i=0;i<60;i++) {try {if((await fetch(origin+'/logowanie')).ok){ready=true;break;}}catch{} await delay(1000);}
  assert.ok(ready,'Dashboard Next did not start');
  const a=await identity('a'),b=await identity('b');
  try {
    await runPowerBrowser(a,b,{origin,url,key,empty:true});
    await runDashboardBrowser(a,b,{origin,url,key});
    await runPowerBrowser(a,b,{origin,url,key});
    await runPowerApi(a,b,createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}}));
    await runBalanceBrowser(a,b,{origin,url,key});
    await runPowerApi(a,b,createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}}),{variant:'balance'});
    await runEliteBrowser(a,b,{origin,url,key});
    await runPowerApi(a,b,createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}}),{variant:'elite'});
    const builderA=await identity('builder-a'),builderB=await identity('builder-b');
    const diagnosticUser=(await builderA.auth.getUser()).data.user.id;
    try {execFileSync('docker',['exec','-i','supabase_db_multisport-wix-sites','psql','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1'],{input:`begin; set local role authenticated; do $probe$ declare m jsonb; begin perform set_config('request.jwt.claims','${JSON.stringify({sub:diagnosticUser,role:'authenticated'})}',true); perform set_config('request.headers','${JSON.stringify({'x-media-capability':capability})}',true); m:=public.media_mutate('reserve'); perform public.media_mutate('finish',(m->>'id')::uuid,'{"mime":"image/png","width":64,"height":48,"bytes":300}'); end $probe$; rollback;`,stdio:['pipe','ignore','pipe']});}
    catch(e){const safe=String(e.stderr??'').match(/(?:PL\/pgSQL function[^\n]+|more than one row[^\n]*)/g)??[];console.log('Supplemental isolated media reserve diagnostic: '+safe.join(' | '));}
    const probeIdentity=await identity('media-diagnostic');
    const probe=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{headers:{'x-media-capability':capability}}});
    const probeSession=(await probeIdentity.auth.getSession()).data.session;
    await probe.auth.setSession({access_token:probeSession.access_token,refresh_token:probeSession.refresh_token});
    const probeResult=await probe.rpc('media_mutate',{p_op:'reserve'});
    if(probeResult.error?.code==='21000')console.log('Isolated empty-media reserve cardinality diagnostic: '+probeResult.error.message);
    else if(probeResult.data){await probe.rpc('media_mutate',{p_op:'delete',p_id:probeResult.data.id});await probe.rpc('media_mutate',{p_op:'forget',p_id:probeResult.data.id});}
    await probeIdentity.auth.signOut({scope:'local'});await probe.auth.signOut({scope:'local'});
    try {await runBuilderBrowser(builderA,builderB,{origin,url,key});}
    finally {await builderA.auth.signOut({scope:'local'});await builderB.auth.signOut({scope:'local'});}
  }
  finally {await a.auth.signOut({scope:'local'});await b.auth.signOut({scope:'local'});}
} finally {try {process.kill(-server.pid,'SIGTERM');}catch{server.kill();}}
