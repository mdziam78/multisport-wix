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
import {isolatedSql} from './publish-support.mjs';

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
const servers=[];
async function startNext(port){
  const server=spawn('npm',['run','start','--','--hostname','127.0.0.1','--port',String(port)],{stdio:['ignore','pipe','pipe'],env,detached:true});servers.push(server);let reported=false;
  server.stdout.on('data',chunk=>{if(/Ready in/.test(String(chunk)))reported=true;});
  server.stderr.on('data',chunk=>{for(const line of String(chunk).split('\n'))if(/^MS-05-01 media RPC (reserve|finish|delete|forget) code [A-Z0-9]{5}(?: query returned more than one row| more than one row returned by a subquery used as an expression| ON CONFLICT DO UPDATE command cannot affect row a second time)?$/.test(line))console.log(line);});
  for(let i=0;i<60;i++){if(server.exitCode!==null)break;try{if(reported&&(await fetch(`http://localhost:${port}/logowanie`)).ok)return server;}catch{}await delay(1000);}throw new Error('Owned isolated Next process did not start');
}
try {
  await startNext(3000);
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
    await startNext(3001);
    const seedPending=async()=>{
      // Actual server reservation fixture, not a ready object or an isolation
      // assertion. All subsequent draft checks use ordinary clients without this header.
      const serverClient=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{headers:{'x-media-capability':capability}}});
      const session=(await builderA.auth.getSession()).data.session;
      assert.equal((await serverClient.auth.setSession({access_token:session.access_token,refresh_token:session.refresh_token})).error,null);
      const result=await serverClient.rpc('media_mutate',{p_op:'reserve'});assert.ok(!result.error,'Server pending reservation fixture failed');return result.data.id;
    };
    const grantPro=async sdk=>{process.env.PUBLICATION_ISOLATED='1';const id=(await sdk.auth.getUser()).data.user.id;assert.match(id,/^[a-f0-9-]{36}$/);isolatedSql(`select site_data.operator_entitlement('${id}','pro',null,'Controlled builder regression fixture','controlled_test');`);};
    try {await runBuilderBrowser(builderA,builderB,{origin,url,key,secondaryOrigin:'http://localhost:3001',seedPending,grantPro});}
    finally {await builderA.auth.signOut({scope:'local'});await builderB.auth.signOut({scope:'local'});}
  }
  finally {await a.auth.signOut({scope:'local'});await b.auth.signOut({scope:'local'});}
} finally {for(const server of servers){try {process.kill(-server.pid,'SIGTERM');}catch{server.kill();}}}
