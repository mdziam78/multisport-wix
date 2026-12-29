import assert from 'node:assert/strict';
import {execFileSync,execFile} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {createClient} from '@supabase/supabase-js';
import {createServerClient} from '@supabase/ssr';
import {PhotonImage} from '@cf-wasm/photon';

export function isolatedSql(query){
  assert.equal(process.env.PUBLICATION_ISOLATED,'1','SQL setup is restricted to the disposable CLI stack');
  try{return execFileSync('docker',['exec','-i','supabase_db_multisport-wix-sites','psql','-U','postgres','-d','postgres','-At','-v','ON_ERROR_STOP=1'],{input:query,encoding:'utf8',stdio:['pipe','pipe','pipe']}).trim();}
  catch{throw new Error('Isolated publication SQL operation failed (details withheld)');}
}
export async function isolatedSqlConcurrent(query){
  assert.equal(process.env.PUBLICATION_ISOLATED,'1');
  // Use the child's stdin, never command arguments or output, for SQL fixtures.
  return new Promise((resolve,reject)=>{
    const child=execFile('docker',['exec','-i','supabase_db_multisport-wix-sites','psql','-U','postgres','-d','postgres','-At','-v','ON_ERROR_STOP=1'],{encoding:'utf8'},(error,stdout)=>error?reject(new Error('Concurrent isolated SQL operation failed')):resolve(stdout.trim()));
    child.stdin.end(query);
  });
}
export async function confirmedIdentity(url,key,origin,label){
  assert.equal(url,'http://127.0.0.1:54321');
  const storage=new Map(),sdk=createClient(url,key,{auth:{flowType:'pkce',persistSession:true,autoRefreshToken:false,detectSessionInUrl:false,storage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}}});
  const email=`publish-${label}-${crypto.randomUUID()}@example.test`,password=`Publish-${crypto.randomUUID()}!`;
  const signup=await sdk.auth.signUp({email,password,options:{emailRedirectTo:origin+'/auth/confirm'}});assert.equal(signup.error,null,'Actual signup failed');assert.equal(signup.data.session,null);
  let html;
  for(let i=0;i<45;i++){const messages=await(await fetch('http://127.0.0.1:54324/api/v1/messages')).json();const m=messages.messages?.find(m=>m.To?.some(t=>t.Address===email));if(m){html=(await(await fetch(`http://127.0.0.1:54324/api/v1/message/${m.ID}`)).json()).HTML;break;}await delay(1000);}
  assert.ok(html,'Actual confirmation email not received');
  const link=[...html.matchAll(/href="([^"]+)"/g)].map(m=>new URL(m[1].replaceAll('&amp;','&'))).find(u=>u.origin===url&&u.pathname==='/auth/v1/verify'&&u.searchParams.get('type')==='signup');assert.ok(link);
  const verified=await fetch(link,{redirect:'manual'}),destination=new URL(verified.headers.get('location'));assert.equal(destination.origin,origin);assert.ok(destination.searchParams.get('code'));
  assert.equal((await sdk.auth.exchangeCodeForSession(destination.searchParams.get('code'))).error,null);assert.ok((await sdk.auth.getUser()).data.user?.email_confirmed_at);return sdk;
}
export async function authenticatedContext(browser,sdk,{url,key,origin,hosted=false}){
  const context=await browser.newContext({viewport:{width:1440,height:1000}});
  if(sdk){const jar=new Map(),ssr=createServerClient(url,key,{cookies:{getAll:()=>[...jar].map(([name,value])=>({name,value})),setAll:values=>values.forEach(v=>jar.set(v.name,v.value))}});const session=(await sdk.auth.getSession()).data.session;assert.ok(session);assert.equal((await ssr.auth.setSession({access_token:session.access_token,refresh_token:session.refresh_token})).error,null);await context.addCookies([...jar].map(([name,value])=>({name,value,url:origin,httpOnly:true,secure:hosted,sameSite:'Lax'})));}return context;
}
export async function uploadSynthetic(context,origin){
  const image=new PhotonImage(new Uint8Array(64*48*4).map((_,i)=>i%4===3?255:i%251),64,48);
  let png;try{png=Buffer.from(image.get_bytes());}finally{image.free();}
  const r=await context.request.post(origin+'/app/api/media',{headers:{origin,'content-type':'image/png'},data:png});assert.equal(r.status(),201,'Actual owned upload failed');return (await r.json()).id;
}
export async function rpc(sdk,name,args={}){const r=await sdk.rpc(name,args);assert.equal(r.error?.code??null,null,`Publication RPC ${name} failed (${r.error?.code??'unknown'})`);return r.data;}
export async function command(sdk,op,{variant,slug,revision,requestId,publicationId,epoch,licenseVersion}={}){
  const state=await rpc(sdk,'publication_status'),owned=await rpc(sdk,'site_get');
  const result=await sdk.rpc('publication_command',{p_op:op,p_expected_state:epoch??state.epoch,p_expected_license:licenseVersion??state.licenseVersion,p_expected_revision:revision??owned.draft.revision,p_request:requestId??crypto.randomUUID(),p_variant:variant??state.variant,...(slug!==undefined?{p_slug:slug}:{}),p_expected_publication:publicationId===undefined?(state.publication?.id??null):publicationId});
  if(result.error&&/^permission denied for (?:schema|table|function) [a-z_]+$/.test(result.error.message))console.error('MS-07-01 '+result.error.message);return result;
}
export async function successfulCommand(sdk,op,options){const r=await command(sdk,op,options);assert.equal(r.error?.code??null,null,`Command ${op} failed (${r.error?.code??'unknown'})`);assert.equal(r.data?.error,undefined,`Command ${op} rejected`);return r.data;}

// Test fixtures explicitly satisfy the NEW publication contract. No runtime
// endpoint is mocked and no permission is fabricated by these helpers.
export async function ownedFixture(context,origin,payload){const id=await uploadSynthetic(context,origin);return {...structuredClone(payload),hero:{asset:'media:'+id,alt:payload.hero.alt},appearance:payload.appearance.variant==='reference'?{variant:'power',color:'lime'}:payload.appearance};}
export async function prepareAddress(sdk){const state=await rpc(sdk,'publication_status');if(!state.slug)await successfulCommand(sdk,'reserve',{slug:'regression-'+crypto.randomUUID().slice(0,12)});}
const requests=new WeakMap();
export async function cycleRpc(sdk,name,args={}){
  if(!['site_publish','site_withdraw'].includes(name))return sdk.rpc(name,args);
  const owned=await sdk.rpc('site_get');if(owned.error||owned.data?.site.id!==args.p_site_id)return sdk.rpc(name,args);
  const stateResult=await sdk.rpc('publication_status');if(stateResult.error)return stateResult;const state=stateResult.data;
  const op=name==='site_publish'?'publish':'withdraw';
  const fingerprint=JSON.stringify([op,args,state.epoch,state.licenseVersion]);let jar=requests.get(sdk);if(!jar){jar=new Map();requests.set(sdk,jar);}if(!jar.has(fingerprint))jar.set(fingerprint,crypto.randomUUID());
  const result=await sdk.rpc('publication_command',{p_op:op,p_expected_state:state.epoch,p_expected_license:state.licenseVersion,p_expected_revision:args.p_expected_revision??owned.data.draft.revision,p_request:jar.get(fingerprint),p_variant:state.tier==='pro'?'pro':'free',p_expected_publication:op==='withdraw'?(state.publication?args.p_expected_publication_id:null):(state.publication?.id??null)});
  if(result.error||result.data?.error)return result;
  return {data:op==='publish'?result.data.publication:(await sdk.rpc('site_get')).data.site,error:null};
}
