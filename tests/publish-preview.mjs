// Dedicated PREVIEW only. Real Auth sessions and normal Cloudflare Access.
// Credentials enter through the local masked dialog's anonymous stdin pipe.
import nextEnv from '@next/env';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,existsSync,unlinkSync} from 'node:fs';
import {setTimeout as delay} from 'node:timers/promises';
import {createInterface,emitKeypressEvents} from 'node:readline';
import {createClient} from '@supabase/supabase-js';
import {chromium,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {PhotonImage} from '@cf-wasm/photon';
import jsQR from 'jsqr';
import {minimalExample} from '../src/page-engine/examples.ts';
import {availableTemplates} from '../src/page-engine/appearance.mjs';
import {authenticatedContext,uploadSynthetic,rpc,command,successfulCommand} from './publish-support.mjs';
import {runSiteSuite} from './sites-api.mjs';

nextEnv.loadEnvConfig(process.cwd());
const origin='https://multisport-wix-preview.mdziam.workers.dev';
const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
assert.equal(url,'https://mqghzirkukunddwlktig.supabase.co');assert.ok(key?.startsWith('sb_publishable_'));
const nativeInput=process.argv.includes('--credentials-stdin');assert.ok(nativeInput||process.stdin.isTTY,'Interactive local terminal required');
async function line(question){const rl=createInterface({input:process.stdin,output:process.stdout});try{return (await new Promise(resolve=>rl.question(question,resolve))).trim();}finally{rl.close();}}
async function password(question){
  process.stdout.write(question);emitKeypressEvents(process.stdin);process.stdin.setRawMode(true);process.stdin.resume();
  return new Promise((resolve,reject)=>{let value='';const finish=()=>{process.stdin.off('keypress',handler);process.stdin.setRawMode(false);process.stdin.pause();process.stdout.write('\n');};const handler=(text,key)=>{
    if(key?.ctrl&&key.name==='c'){finish();reject(new Error('Cancelled'));}
    else if(key?.name==='return'){finish();resolve(value);}
    else if(key?.ctrl&&key.name==='u'){process.stdout.write('\b \b'.repeat(Array.from(value).length));value='';}
    else if(key?.name==='backspace'){if(value){value=Array.from(value).slice(0,-1).join('');process.stdout.write('\b \b');}}
    else if(text&&!key?.ctrl&&!key?.meta&&!text.includes('\u001b')){value+=text;process.stdout.write('*'.repeat(Array.from(text).length));}
  };process.stdin.on('keypress',handler);});
}
mkdirSync('.cloudflare',{recursive:true});
const startedAt=new Date().toISOString(),runId=crypto.randomUUID(),clients=[],contexts=[];
const report={contract:'MS-07-01',runId,startedAt,status:'running',api:[],ui:[],stage:'login',environment:'hosted PREVIEW ordinary confirmed A/B/anon; normal Access'};
const summary='.cloudflare/publication-preview-result.json',requestFile='.cloudflare/publication-operator-request.json',responseFile='.cloudflare/publication-operator-response.json';
const persist=()=>writeFileSync(summary,JSON.stringify(report,null,2));
function pass(kind,label){report[kind].push({label,status:'PASS'});persist();}
// Operator requests contain controlled UUIDs and closed test actions, never SQL,
// credentials or tokens. The supervising operator must verify owner consent,
// manifest/runId and target project before each real private DB operation.
async function operator(action,extra={}){
  report.stage='operator-'+action;persist();const nonce=crypto.randomUUID();
  if(existsSync(responseFile))unlinkSync(responseFile);
  writeFileSync(requestFile,JSON.stringify({contract:'MS-07-01',runId,commit:report.commit,nonce,action,...extra},null,2));
  console.log('MS-07-01 awaiting authorized operator: '+action);
  for(let i=0;i<1800;i++){if(existsSync(responseFile)){let r;try{r=JSON.parse(readFileSync(responseFile,'utf8'));}catch{}if(r?.runId===runId&&r.nonce===nonce){assert.equal(r.status,'completed','Operator operation not completed');unlinkSync(requestFile);return r;}}await delay(1000);}
  throw new Error('Operator step timed out');
}
let browser;
try{
  report.stage='credentials-local-input';persist();
  const credentials=nativeInput?JSON.parse(readFileSync(0,'utf8')):{consent:await line('MS-07-01: controlled synthetic A/B only. Type TEST: ')==='TEST',accounts:[]};assert.equal(credentials.consent,true);
  if(!nativeInput)for(const label of ['A','B'])credentials.accounts.push({email:await line('Account '+label+' email: '),password:await password('Account '+label+' password (masked, Ctrl+U clears): ')});
  assert.equal(credentials.accounts?.length,2);
  for(const [index,entry] of credentials.accounts.entries()){
    report.stage=index?'login-B':'login-A';persist();
    const sdk=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
    const r=await sdk.auth.signInWithPassword({email:entry.email,password:entry.password});entry.password='';
    if(r.error){report.authDiagnostic={code:['invalid_credentials','email_not_confirmed','over_request_rate_limit','user_banned','request_timeout'].includes(r.error.code)?r.error.code:'auth_request_failed',status:Number.isInteger(r.error.status)?r.error.status:null};throw new Error('Normal Auth failed');}
    clients.push(sdk);report.stage=index?'confirmed-B':'confirmed-A';persist();
    assert.ok(r.data.user?.email_confirmed_at&&!r.data.user.is_anonymous,'Normal confirmed login required');
  }
  const [a,b]=clients,anon=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  report.stage='distinct-identities';persist();
  const ids=[];for(const sdk of clients)ids.push((await sdk.auth.getUser()).data.user.id);assert.notEqual(ids[0],ids[1]);
  const baseline=[];for(const [index,sdk] of clients.entries()){report.stage=index?'synthetic-baseline-B':'synthetic-baseline-A';persist();const owned=await rpc(sdk,'site_get');assert.ok(!owned||Object.keys(owned.draft.payload).length===0||/^MS-/.test(owned.draft.payload.business?.name??''),'Only empty or explicitly marked synthetic drafts may be changed');baseline.push(owned);}
  writeFileSync('.cloudflare/publication-controlled-accounts.json',JSON.stringify({contract:'MS-07-01',runId,startedAt,owners:ids,syntheticOnly:true},null,2));
  browser=await chromium.launch({headless:false});
  for(const sdk of [a,b,null])contexts.push(await authenticatedContext(browser,sdk,{url,key,origin,hosted:true}));
  const [ca,cb,cn]=contexts,pages=[];
  report.stage='normal-access-sign-in';persist();console.log('Complete normal Cloudflare Access in all three test windows. No credentials in chat.');
  for(const [index,c] of contexts.entries()){
    report.accessContext=['A','B','anon'][index];persist();
    const p=await c.newPage();pages.push(p);
    // Log only a closed origin category, never Access URLs/query, cookies or OTP.
    const accessState=()=>{const u=new URL(p.url());report.accessPage=u.origin===origin?'preview':u.hostname==='dash.cloudflare.com'?'cloudflare-dashboard':u.hostname.endsWith('.cloudflareaccess.com')?'cloudflare-access':'other';persist();};
    p.on('framenavigated',frame=>{if(frame===p.mainFrame())accessState();});
    await p.goto(origin+'/logowanie',{waitUntil:'domcontentloaded'});await p.bringToFront();accessState();
    await p.waitForURL(u=>u.origin===origin,{timeout:1800000});p.on('dialog',d=>d.accept());
  }
  const deployment=await(await contexts[2].request.get(origin+'/api/preview/status')).json();assert.equal(deployment.environment,'preview');assert.match(deployment.commit,/^[a-f0-9]{40}$/);report.commit=deployment.commit;persist();
  const [pa,pb,pn]=pages;
  const request=(c,path,method='get',data,headers={})=>c.request[method](origin+path,{...(data!==undefined?{data}:{}),headers:{...(method==='get'?{}:{origin}),...headers}});
  report.stage='page-and-media-baseline';persist();
  await pa.goto(origin+'/app');await pa.goto(origin+'/app/edytuj');assert.deepEqual(await rpc(a,'site_get'),baseline[0]);
  const media=[];for(const c of [ca,cb])media.push(await uploadSynthetic(c,origin));
  const docs=media.map((id,i)=>({...structuredClone(minimalExample),business:{...minimalExample.business,name:'MS-07-01 syntetyczna pracownia '+(i?'B':'A')},hero:{asset:'media:'+id,alt:'Syntetyczny obraz kontrolowany'},appearance:{variant:'power',color:'lime'}}));
  const owned=[];
  async function save(sdk,payload){const current=await rpc(sdk,'site_get');return rpc(sdk,'site_save_draft',{p_site_id:current.site.id,p_expected_revision:current.draft.revision,p_format_version:1,p_payload:payload});}
  for(let i=0;i<2;i++){if(!baseline[i])await rpc(clients[i],'site_create');owned.push(await rpc(clients[i],'site_get'));await save(clients[i],docs[i]);}
  pass('api','GET never creates; own synthetic uploads and persistent own drafts');
  const sites=owned.map(v=>v.site.id),historyBefore=await rpc(a,'site_history',{p_site_id:sites[0],p_limit:50});
  async function allHistory(sdk,site){const rows=[];let before;for(let i=0;i<100;i++){const page=await rpc(sdk,'site_history',{p_site_id:site,p_limit:50,...(before?{p_before_number:before}:{})});rows.push(...page);if(page.length<50)return rows;before=page.at(-1).publication_number;}throw new Error('Controlled history exceeds test budget');}
  for(const sdk of [b,anon])for(const [name,args] of [['site_history',{p_site_id:sites[0]}],['site_save_draft',{p_site_id:sites[0],p_expected_revision:(await rpc(a,'site_get')).draft.revision,p_format_version:1,p_payload:docs[0]}],['site_restore',{p_site_id:sites[0],p_publication_id:crypto.randomUUID(),p_expected_revision:1}]])assert.ok((await sdk.rpc(name,args)).error,'Cross-owner operation must fail');
  for(const [c,code] of [[cb,404],[cn,401]])assert.equal((await request(c,'/app/api/media/'+media[0])).status(),code);
  assert.equal((await request(cn,'/app/api/publication')).status(),401);
  pass('api','current A/B/anon draft, history, restore, publication status and private media isolation');
  await operator('initialize-free-and-campaign');
  const initialStates=await Promise.all(clients.map(sdk=>rpc(sdk,'publication_status')));
  if(initialStates.every(s=>!s.locked)){
    const shared='ms07-race-'+runId.slice(0,8),race=await Promise.all(clients.map(sdk=>command(sdk,'reserve',{slug:shared})));
    assert.equal(race.filter(r=>!r.error&&!r.data?.error).length,1);assert.equal(race.filter(r=>r.data?.error==='slug_taken').length,1);pass('api','actual concurrent hosted A/B address reservation has one winner and one collision');
  }else report.notRun=['New hosted reservation collision requires two never-published controlled pages; immutable slugs preserved on rerun.'];
  const slugs=[];
  for(let i=0;i<2;i++){let state=await rpc(clients[i],'publication_status');if(!state.slug)state=await successfulCommand(clients[i],'reserve',{slug:'ms07-'+(i?'b':'a')+'-'+runId.slice(0,8)});slugs.push(state.slug);}
  report.stage='full-current-site-engine-matrix';persist();
  const engine=await runSiteSuite(a,b,anon,{heroAsset:'media:'+media[0]});
  for(const label of engine.checks)pass('api','current engine A/B/anon: '+label);
  await save(a,docs[0]);
  if(!(await rpc(b,'publication_status')).locked){assert.equal((await command(b,'reserve',{slug:slugs[0]})).data?.error,'slug_taken');}
  for(const slug of ['api','a--b','123','a%2fb'])assert.equal((await command(a,'reserve',{slug})).data?.error,(await rpc(a,'publication_status')).locked?'slug_locked':'invalid_slug');
  pass('api','real hosted address reservation, reserved/unsafe names and common namespace');
  await save(b,{});assert.equal((await command(b,'publish')).error?.code,'22023');await save(b,docs[1]);
  await pa.goto(origin+'/app');await pa.locator('#publication-variant').selectOption('free');
  await pa.getByRole('button',{name:(await rpc(a,'publication_status')).publication?'Opublikuj zmiany':'Opublikuj',exact:true}).focus();await pa.keyboard.press('Enter');
  await expect(pa.getByRole('region',{name:'Adres i kod QR'})).toBeVisible();await pa.reload();pass('ui','keyboard explicit FREE publish and persisted state after refresh');
  let state=await rpc(a,'publication_status');const first=state.publication,publicMedia=`/api/media/current/${sites[0]}/${media[0]}`;
  report.addresses={free:origin+'/p/'+slugs[0],pro:origin+'/p-pro/'+slugs[1]};persist();
  await pn.goto(report.addresses.free);await expect(pn.getByRole('region',{name:'Reklama'})).toBeVisible();await expect(pn.getByAltText('Syntetyczny obraz kontrolowany',{exact:true})).toHaveJSProperty('naturalWidth',64);
  for(const width of [360,768,1440]){await pn.setViewportSize({width,height:1000});assert.equal(await pn.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.equal((await new AxeBuilder({page:pn}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations.length,0);}
  pass('ui','real FREE page with central ad, own image, 360/768/1440, axe and no overflow');
  const qr=await request(ca,'/app/api/publication/qr?download=1');assert.equal(qr.status(),200);const decoded=PhotonImage.new_from_byteslice(new Uint8Array(await qr.body()));try{assert.equal(jsQR(new Uint8ClampedArray(decoded.get_raw_pixels()),decoded.get_width(),decoded.get_height())?.data,report.addresses.free);}finally{decoded.free();}pass('api','downloaded hosted QR actually decodes to active FREE PREVIEW projection');
  const frozen=await rpc(a,'site_history',{p_site_id:sites[0],p_limit:50});await save(a,{...docs[0],business:{...docs[0].business,name:'MS-07-01 nieopublikowany draft'}});assert.deepEqual(await rpc(a,'site_history',{p_site_id:sites[0],p_limit:50}),frozen);await pn.reload();await expect(pn.getByRole('heading',{name:docs[0].business.name,exact:true})).toBeVisible();
  assert.equal((await command(a,'publish',{revision:first.source_draft_revision})).error?.code,'40001');pass('api','draft never changes active immutable snapshot; stale revision rejected');
  const before=await rpc(a,'publication_status');assert.equal((await request(ca,'/app/api/publication','post',{op:'withdraw',epoch:before.epoch,revision:1,licenseVersion:before.licenseVersion,requestId:crypto.randomUUID(),variant:'free',publicationId:first.id},{origin:'https://evil.invalid','content-type':'application/json'})).status(),403);assert.deepEqual(await rpc(a,'publication_status'),before);
  assert.ok((await a.rpc('operator_campaign',{p_active:false})).error);assert.ok((await a.rpc('operator_entitlement',{p_tier:'pro'})).error);pass('api','foreign Origin and forged operator RPC denied without changes');
  await operator('change-campaign');await pn.reload();await expect(pn.getByRole('heading',{name:'MS-07-01 druga kampania syntetyczna',exact:true})).toBeVisible();assert.deepEqual(await rpc(a,'site_history',{p_site_id:sites[0],p_limit:50}),frozen);pass('ui','central campaign changes without client snapshot republication');
  await operator('grant-pro');assert.equal((await rpc(a,'publication_status')).variant,'free');await successfulCommand(a,'variant',{variant:'pro'});assert.equal((await rpc(a,'publication_status')).publication.id,first.id);
  const redirect=await cn.request.get(report.addresses.free,{maxRedirects:0});assert.equal(redirect.status(),308);assert.equal(redirect.headers().location,origin+'/p-pro/'+slugs[0]);
  await pn.goto(origin+'/p-pro/'+slugs[0]);await expect(pn.getByRole('region',{name:'Reklama'})).toHaveCount(0);assert.equal(await pn.locator('a[href="https://www.multisport.pl/"]').count(),0);pass('ui','grant retains FREE until explicit PRO; real 308; PRO has no ad or branding');
  const second=await uploadSynthetic(ca,origin);await save(a,{...docs[0],hero:{asset:'media:'+second,alt:'Drugi obraz syntetyczny'}});assert.equal((await request(cn,`/api/media/current/${sites[0]}/${second}`)).status(),404);await successfulCommand(a,'publish',{variant:'pro'});assert.equal((await request(cn,publicMedia)).status(),404);assert.equal((await request(cn,`/api/media/current/${sites[0]}/${second}`)).status(),200);assert.equal((await request(ca,'/app/api/media/'+media[0],'delete')).status(),409);pass('api','new draft image private until publish, historical image closed, historical delete blocked');
  await operator('revoke-pro-a');assert.equal((await request(cn,'/p-pro/'+slugs[0])).status(),404);assert.equal((await request(cn,`/api/media/current/${sites[0]}/${second}`)).status(),404);assert.equal(await rpc(anon,'site_current_publication',{p_site_id:sites[0]}),null);pass('api','actual revoke immediately closes PRO HTML, media and raw snapshot projection');
  await operator('regrant-pro-a');assert.equal((await request(cn,'/p-pro/'+slugs[0])).status(),404);await successfulCommand(a,'variant',{variant:'pro'});pass('api','regrant cannot resurrect PRO; explicit activation required');
  for(const t of availableTemplates)for(const color of t.palettes){report.stage=`palettes-${t.id}-${color}`;persist();await save(a,{...docs[0],appearance:{variant:t.id,color}});await successfulCommand(a,'publish',{variant:'pro'});for(const width of [360,768,1440]){await pn.setViewportSize({width,height:1000});await pn.goto(origin+'/p-pro/'+slugs[0]);await expect(pn.locator(`[data-template="${t.id}"]`)).toHaveAttribute('data-palette',color);assert.equal(await pn.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.equal((await new AxeBuilder({page:pn}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations.length,0);}pass('ui',`hosted ${t.id}/${color} three widths and axe`);}
  await pa.goto(origin+'/app');await pa.getByRole('button',{name:'Wycofaj publikację',exact:true}).click();await expect(pa.getByText('Brak aktywnej publikacji.',{exact:true})).toBeVisible();assert.equal((await request(cn,'/p-pro/'+slugs[0])).status(),404);assert.equal((await request(ca,'/app/api/publication/qr')).status(),404);assert.equal((await command(a,'reserve',{slug:slugs[0]+'x'})).data.error,'slug_locked');
  if(await pa.getByRole('button',{name:'Pokaż starsze publikacje',exact:true}).count())await pa.getByRole('button',{name:'Pokaż starsze publikacje',exact:true}).click();
  await pa.getByRole('button',{name:`Przywróć wersję ${first.publication_number} do draftu`,exact:true}).click();await expect(pa.getByText('Przywrócono draft. Wymaga osobnej publikacji.',{exact:true})).toBeVisible();assert.equal(await rpc(anon,'site_current_publication',{p_site_id:sites[0]}),null);await pa.locator('#publication-variant').selectOption('free');await pa.getByRole('button',{name:'Opublikuj',exact:true}).click();await expect(pa.getByRole('region',{name:'Adres i kod QR'})).toBeVisible();pass('ui','real hosted withdraw/restore-to-draft/explicit FREE publication, locked slug and absent QR while withdrawn');
  await successfulCommand(b,'publish',{variant:'pro'});await operator('finalize-a-free-b-pro');
  await pb.goto(origin+'/app');await expect(pb.getByRole('region',{name:'Adres i kod QR'})).toContainText(report.addresses.pro);pass('ui','ordinary owner B dashboard shows its actual PRO address after refresh');
  for(const [path,ad] of [[report.addresses.free,true],[report.addresses.pro,false]]){const response=await cn.request.get(path);assert.equal(response.status(),200);assert.ok(response.headers()['cache-control'].includes('no-store'));assert.ok(response.headers()['x-robots-tag'].includes('noindex'));await pn.goto(path);await expect(pn.getByRole('region',{name:'Reklama'})).toHaveCount(ad?1:0);}
  const finalHistory=await allHistory(a,sites[0]);assert.deepEqual(finalHistory.find(p=>p.id===first.id),first);for(const old of historyBefore)assert.deepEqual(finalHistory.find(p=>p.id===old.id),old);
  pass('api','final real A FREE and B PRO, no-store/noindex and all baseline snapshots unchanged');
  report.status='passed';report.stage='complete';
}catch{report.status='failed';report.message='Hosted check failed at recorded stage; assertion diffs, credentials and response bodies withheld.';process.exitCode=1;}
finally{report.finishedAt=new Date().toISOString();persist();for(const c of contexts)await c.close();if(browser)await browser.close();for(const sdk of clients)await sdk.auth.signOut({scope:'local'});console.log('MS-07-01 hosted result: '+report.status+'; safe summary: '+summary);}
