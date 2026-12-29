import assert from 'node:assert/strict';
import {execFileSync,spawn} from 'node:child_process';
import {randomBytes,createHash} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {createClient} from '@supabase/supabase-js';
import {chromium,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {PhotonImage} from '@cf-wasm/photon';
import jsQR from 'jsqr';
import {minimalExample} from '../src/page-engine/examples.ts';
import {availableTemplates} from '../src/page-engine/appearance.mjs';
import {validSlug,campaignConfig,reservedSlugs} from '../src/features/publish/model.ts';
import {isolatedSql,confirmedIdentity,authenticatedContext,uploadSynthetic,rpc,command,successfulCommand} from './publish-support.mjs';

process.env.PUBLICATION_ISOLATED='1';
const stack=JSON.parse(execFileSync('npx',['--yes','supabase@3.1.0','status','-o','json'],{encoding:'utf8',stdio:['ignore','pipe','pipe']}));
const key=stack.PUBLISHABLE_KEY??stack.ANON_KEY??stack.publishable_key??stack.anon_key??stack.api?.publishable_key??stack.api?.anon_key;
assert.ok(key);const url='http://127.0.0.1:54321',origin='http://localhost:3000';
const capability=randomBytes(32).toString('base64url'),digest=createHash('sha256').update(capability).digest('hex');
isolatedSql(`insert into site_data.media_capability(token_hash) values('${digest}');`);
const env={...process.env,NEXT_PUBLIC_SUPABASE_URL:url,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:key,MEDIA_CAPABILITY:capability,PUBLICATION_HOST_MODE:'isolated'};delete env.APP_ENV;
execFileSync('npm',['run','build'],{stdio:'inherit',env});
// Match the canonical local origin so Next treats its absolute rewrite as
// internal. Host-header routing is still exercised with the real .test Host.
const server=spawn('npm',['run','start','--','--hostname','localhost','--port','3000'],{stdio:['ignore','pipe','pipe'],env,detached:true});
for(const stream of [server.stdout,server.stderr])stream.on('data',chunk=>{for(const line of String(chunk).split('\n'))if(/^MS-07-01 public-(?:proxy|page) [a-z0-9= ]+$/.test(line))console.log(line);});
let browser;const contexts=[];let api=0,ui=0;
const pass=(label)=>{api++;console.log('PASS publish isolated API: '+label);};
try{
  let ready=false;for(let i=0;i<60;i++){try{if((await fetch(origin+'/logowanie')).ok){ready=true;break;}}catch{}await delay(1000);}assert.ok(ready,'Owned isolated Next failed to start');
  const a=await confirmedIdentity(url,key,origin,'a'),b=await confirmedIdentity(url,key,origin,'b'),anon=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  browser=await chromium.launch();const options={url,key,origin},ca=await authenticatedContext(browser,a,options),cb=await authenticatedContext(browser,b,options),cn=await authenticatedContext(browser,null,options);contexts.push(ca,cb,cn);
  const pa=await ca.newPage(),pn=await cn.newPage();pa.on('dialog',d=>d.accept());
  await pa.goto(origin+'/app');assert.equal(await rpc(a,'site_get'),null);await pa.goto(origin+'/app/edytuj');assert.equal(await rpc(a,'site_get'),null);pass('GET and editor do not create a page');
  const mediaA=await uploadSynthetic(ca,origin),mediaB=await uploadSynthetic(cb,origin);
  const fixture=(id,name)=>({...structuredClone(minimalExample),business:{...minimalExample.business,name},hero:{asset:'media:'+id,alt:'Kontrolowany obraz syntetyczny'},appearance:{variant:'power',color:'lime'}});
  const docA=fixture(mediaA,'MS-07-01 syntetyczna pracownia A'),docB=fixture(mediaB,'MS-07-01 syntetyczna pracownia B');
  const siteA=await rpc(a,'site_create'),siteB=await rpc(b,'site_create');
  const slugs=['abc','a12','a-b','ab','123','Abc','abc-','a--b','a%2fb','ąbc','a'.repeat(40),'a'.repeat(41),...reservedSlugs];
  const sqlLiteral=value=>"'"+JSON.stringify(value).replaceAll("'","''")+"'::jsonb";
  assert.deepEqual(JSON.parse(isolatedSql(`select jsonb_agg(site_data.slug_valid(v)) from jsonb_array_elements_text(${sqlLiteral(slugs)}) v;`)),slugs.map(validSlug));pass('same slug corpus in JS and real PostgreSQL, including reserved route names');
  async function save(sdk,payload){const owned=await rpc(sdk,'site_get');return rpc(sdk,'site_save_draft',{p_site_id:owned.site.id,p_expected_revision:owned.draft.revision,p_format_version:1,p_payload:payload});}
  await save(a,docA);await save(b,docB);
  const shared='ms07-'+crypto.randomUUID().slice(0,12),collision=await Promise.all([command(a,'reserve',{slug:shared}),command(b,'reserve',{slug:shared})]);assert.equal(collision.filter(r=>!r.error&&!r.data?.error).length,1);assert.equal(collision.filter(r=>r.data?.error==='slug_taken').length,1);pass('concurrent FREE/PRO namespace reservation admits exactly one owner');
  const slugA='ms07-a-'+crypto.randomUUID().slice(0,8),slugB='ms07-b-'+crypto.randomUUID().slice(0,8);
  await successfulCommand(b,'reserve',{slug:slugB});
  let limited=false;for(let i=0;i<12;i++){const result=await command(b,'reserve',{slug:'bad/name'});assert.equal(result.error,null);assert.ok(['invalid_slug','rate_limit'].includes(result.data.error));if(result.data.error==='rate_limit'){limited=true;break;}}assert.ok(limited);assert.equal((await rpc(b,'publication_status')).slug,slugB);pass('failed reservation attempts consume the database rate limit without losing the prior address');
  await pa.goto(origin+'/app');await pa.locator('#publication-slug').fill(slugA);await pa.getByRole('button',{name:'Zarezerwuj adres',exact:true}).click();await expect(pa.getByText('Zarezerwowano adres. Nie opublikowano strony.',{exact:true})).toBeVisible();ui++;
  assert.equal((await cn.request.get(origin+'/p/'+slugA)).status(),404);
  assert.equal((await a.rpc('site_publish',{p_site_id:siteA.id,p_expected_revision:(await rpc(a,'site_get')).draft.revision})).error?.code,'22023');
  await save(b,{});assert.equal((await command(b,'publish')).error?.code,'22023');assert.equal(await rpc(anon,'site_current_publication',{p_site_id:siteB.id}),null);await save(b,docB);pass('reservation alone is not public; legacy RPC and incomplete publication fail closed');
  for(const sdk of [a,b,anon])for(const table of ['publication_addresses','publication_entitlements','publication_campaigns','publication_audit']){assert.ok((await sdk.from(table).select('*')).error);assert.ok((await sdk.from(table).insert({})).error);assert.ok((await sdk.schema('site_data').from(table).select('*')).error);}pass('registry RLS and private schema deny raw reads/writes for A/B/anon');
  assert.equal((await a.auth.updateUser({data:{plan:'pro'}})).error,null);assert.equal((await rpc(a,'publication_status')).tier,'free');assert.ok((await a.rpc('operator_entitlement',{p_owner:(await a.auth.getUser()).data.user.id,p_tier:'pro'})).error);pass('editable Auth metadata and forged operator RPC cannot grant PRO');
  const campaign={graphic:'multisport-mark',heading:'MS-07-01 reklama syntetyczna',description:'Kontrolowany test centralnej kampanii.',cta:'Poznaj Multisport',url:'https://www.multisport.pl/'};
  const campaignId=isolatedSql(`select site_data.operator_campaign(null,true,'${JSON.stringify(campaign)}'::jsonb,'Controlled isolated test');`);
  const campaignCorpus=[campaign,{...campaign,graphic:'demo-gym-v1'},{...campaign,heading:'<script>'},{...campaign,url:'https://multisport.pl@evil.invalid/'},{...campaign,url:'https://www.multisport.pl/?next=https://evil.invalid'},{...campaign,graphic:'media:foreign'},{...campaign,heading:' '.repeat(130)+'a'},{...campaign,unknown:'extra'}];
  assert.deepEqual(JSON.parse(isolatedSql(`select jsonb_agg(site_data.campaign_valid(v)) from jsonb_array_elements(${sqlLiteral(campaignCorpus)}) v;`)),campaignCorpus.map(campaignConfig));pass('same campaign safety corpus in JS and PostgreSQL');
  await pa.reload();await pa.getByRole('button',{name:'Opublikuj',exact:true}).click();await expect(pa.getByRole('region',{name:'Adres i kod QR'})).toBeVisible();ui++;
  let state=await rpc(a,'publication_status');assert.ok(state.locked&&state.available);const originalPublication=state.publication;
  const repeat={epoch:state.epoch,licenseVersion:state.licenseVersion,revision:originalPublication.source_draft_revision,requestId:crypto.randomUUID()};const repeated=await Promise.all([command(a,'publish',repeat),command(a,'publish',repeat)]);assert.ok(repeated.every(r=>!r.error&&r.data.publication.id===originalPublication.id));assert.equal((await rpc(a,'site_history',{p_site_id:siteA.id})).length,1);pass('same operation retry is concurrent, idempotent and creates no duplicate snapshot');
  await pn.goto(origin+'/p/'+slugA);await expect(pn.getByRole('heading',{name:docA.business.name,exact:true})).toBeVisible();await expect(pn.getByRole('region',{name:'Reklama'})).toBeVisible();await expect(pn.locator('img').first()).toHaveJSProperty('naturalWidth',64);assert.ok((await cn.request.get(origin+'/p/'+slugA)).headers()['cache-control'].includes('no-store'));ui++;
  const hostFree=await cn.request.get(origin+'/'+slugA,{headers:{host:'www.multisport.test'}});assert.equal(hostFree.status(),200,'Isolated FREE root Host must resolve');assert.ok((await hostFree.text()).includes('http://www.multisport.test/'+slugA));
  for(const headers of [{host:'evil.invalid'},{'x-forwarded-host':'evil.invalid'},{forwarded:'host=evil.invalid'}])assert.equal((await cn.request.get(origin+'/p/'+slugA,{headers})).status(),404);pass('actual isolated Host routing and poisoned header rejection, without DNS');
  const forgedInternal=await cn.request.get(origin+'/p/'+slugA,{headers:{'x-ms-publication-host':'evil.invalid'}});assert.equal(forgedInternal.status(),200);assert.ok((await forgedInternal.text()).includes(origin+'/p/'+slugA));pass('client cannot forge the proxy-derived public authority');
  const publicMedia=`/api/media/current/${siteA.id}/${mediaA}`;assert.equal((await cn.request.get(origin+publicMedia)).status(),200);assert.equal((await cn.request.get(origin+'/app/api/media/'+mediaA)).status(),401);assert.equal((await cb.request.get(origin+'/app/api/media/'+mediaA)).status(),404);pass('anonymous projection reads only active media; owner media remain isolated');
  for(const variant of ['free','pro']){
    if(variant==='pro')break;
    const qr=await ca.request.get(origin+'/app/api/publication/qr');assert.equal(qr.status(),200);const decoded=PhotonImage.new_from_byteslice(new Uint8Array(await qr.body()));try{assert.equal(jsQR(new Uint8ClampedArray(decoded.get_raw_pixels()),decoded.get_width(),decoded.get_height())?.data,origin+'/p/'+slugA);}finally{decoded.free();}
  }pass('actual authenticated PNG QR decodes the active FREE projection');
  const history=await rpc(a,'site_history',{p_site_id:siteA.id});await save(a,{...docA,business:{...docA.business,name:'MS-07-01 zmieniony draft'}});assert.deepEqual(await rpc(anon,'site_current_publication',{p_site_id:siteA.id}),Object.fromEntries(Object.entries(originalPublication).filter(([k])=>k!=='source_draft_revision')));assert.deepEqual(await rpc(a,'site_history',{p_site_id:siteA.id}),history);pass('draft changes do not change active snapshot or history');
  assert.equal((await command(a,'publish',{revision:originalPublication.source_draft_revision})).error?.code,'40001');
  const beforeOrigin=await rpc(a,'publication_status');const badOrigin=await ca.request.post(origin+'/app/api/publication',{headers:{origin:'https://evil.invalid','content-type':'application/json'},data:{op:'withdraw',epoch:beforeOrigin.epoch,revision:1,licenseVersion:beforeOrigin.licenseVersion,requestId:crypto.randomUUID(),variant:'free',publicationId:beforeOrigin.publication.id}});assert.equal(badOrigin.status(),403);assert.deepEqual(await rpc(a,'publication_status'),beforeOrigin);pass('stale revision and foreign Origin cannot alter publication state');
  const changedCampaign={...campaign,heading:'MS-07-01 druga kampania'};
  isolatedSql(`select site_data.operator_campaign('${campaignId}',true,'${JSON.stringify(changedCampaign)}'::jsonb,'Controlled campaign update');`);await pn.reload();await expect(pn.getByRole('heading',{name:changedCampaign.heading,exact:true})).toBeVisible();assert.deepEqual(await rpc(a,'site_history',{p_site_id:siteA.id}),history);pass('central campaign update is immediate and does not change snapshots');
  isolatedSql(`select site_data.operator_campaign('${campaignId}',false,'${JSON.stringify(changedCampaign)}'::jsonb,'Controlled campaign disable');`);await pn.reload();await expect(pn.getByRole('region',{name:'Reklama'})).toHaveCount(0);assert.equal(await pn.locator('a[href="https://www.multisport.pl/"]').count(),1);
  isolatedSql(`select site_data.operator_campaign('${campaignId}',true,'${JSON.stringify(changedCampaign)}'::jsonb,'Controlled campaign enable');`);
  isolatedSql('revoke select(id,active,config) on site_data.publication_campaigns from ms_site_reader;');try{assert.equal((await pn.reload()).status(),200);await expect(pn.getByRole('region',{name:'Reklama'})).toHaveCount(0);assert.equal(await pn.locator('a[href="https://www.multisport.pl/"]').count(),1);}finally{isolatedSql('grant select(id,active,config) on site_data.publication_campaigns to ms_site_reader;');}pass('campaign disable and isolated advertisement-source permission failure preserve the valid FREE page and branding');
  for(const sdk of [a,b,anon])assert.ok((await sdk.rpc('operator_campaign',{p_id:campaignId,p_active:false,p_config:campaign,p_reason:'Unauthorized'})).error);pass('operator campaign API is not exposed to tenants or anonymous users');
  assert.equal((await command(a,'reserve',{slug:slugA+'x'})).data?.error,'slug_locked');assert.equal((await rpc(a,'publication_status')).slug,slugA);pass('slug remains immutable after first publication');
  const ownerA=(await a.auth.getUser()).data.user.id;
  const staleLicense=await rpc(a,'publication_status');
  isolatedSql(`select site_data.operator_entitlement('${ownerA}','pro',null,'Controlled isolated grant','controlled_test');`);
  assert.equal((await command(a,'publish',{licenseVersion:staleLicense.licenseVersion})).error?.code,'40001');pass('operator grant invalidates stale license CAS without changing the existing FREE address');
  assert.equal((await rpc(a,'publication_status')).variant,'free');assert.ok((await cn.request.get(origin+'/p/'+slugA)).ok());
  await successfulCommand(a,'variant',{variant:'pro'});assert.equal((await rpc(a,'publication_status')).publication.id,originalPublication.id);
  const redirect=await cn.request.get(origin+'/p/'+slugA,{maxRedirects:0});assert.equal(redirect.status(),308);assert.equal(redirect.headers().location,origin+'/p-pro/'+slugA);await pn.goto(origin+'/p-pro/'+slugA);await expect(pn.getByRole('region',{name:'Reklama'})).toHaveCount(0);assert.equal(await pn.locator('a[href="https://www.multisport.pl/"]').count(),0);pass('grant does not switch automatically; explicit PRO preserves snapshot and FREE redirects');
  const hostPro=await cn.request.get(origin+'/',{headers:{host:slugA+'.multisport.test'}});assert.equal(hostPro.status(),200);assert.ok((await hostPro.text()).includes('http://'+slugA+'.multisport.test/'));pass('real isolated PRO Host resolves only the active PRO snapshot');
  const qrPro=await ca.request.get(origin+'/app/api/publication/qr?download=1');assert.equal(qrPro.status(),200);assert.ok(qrPro.headers()['content-disposition'].startsWith('attachment'));const qrProImage=PhotonImage.new_from_byteslice(new Uint8Array(await qrPro.body()));try{assert.equal(jsQR(new Uint8ClampedArray(qrProImage.get_raw_pixels()),qrProImage.get_width(),qrProImage.get_height())?.data,origin+'/p-pro/'+slugA);}finally{qrProImage.free();}pass('downloaded PRO PNG QR decodes the actual PRO projection');
  const hero2=await uploadSynthetic(ca,origin),newMedia=`/api/media/current/${siteA.id}/${hero2}`;
  await save(a,{...docA,hero:{asset:'media:'+hero2,alt:'Drugi syntetyczny obraz'}});assert.equal((await cn.request.get(origin+newMedia)).status(),404);assert.equal((await cn.request.get(origin+publicMedia)).status(),200);await successfulCommand(a,'publish',{variant:'pro'});assert.equal((await cn.request.get(origin+newMedia)).status(),200);assert.equal((await cn.request.get(origin+publicMedia)).status(),404);assert.equal((await ca.request.delete(origin+'/app/api/media/'+mediaA,{headers:{origin}})).status(),409);pass('new draft media stay private; explicit publication changes the authorized media set and history prevents deletion');
  isolatedSql(`select site_data.operator_entitlement('${ownerA}','free',null,'Controlled isolated revoke','controlled_test');`);assert.equal((await cn.request.get(origin+'/p-pro/'+slugA)).status(),404);assert.equal((await cn.request.get(origin+publicMedia)).status(),404);assert.equal((await cn.request.get(origin+newMedia)).status(),404);assert.equal(await rpc(anon,'site_current_publication',{p_site_id:siteA.id}),null);await pa.reload();await expect(pa.getByRole('heading',{name:'Nie udało się odczytać strony'})).toHaveCount(0);pass('revoke closes PRO HTML, media and old raw projection without losing private history');
  isolatedSql(`select site_data.operator_entitlement('${ownerA}','pro',null,'Controlled isolated regrant','controlled_test');`);assert.equal((await cn.request.get(origin+'/p-pro/'+slugA)).status(),404);pass('regrant cannot resurrect the old PRO activation');
  await pa.reload();await pa.getByRole('button',{name:'Aktywuj adres PRO',exact:true}).click();await expect(pa.getByRole('region',{name:'Adres i kod QR'})).toBeVisible();ui++;
  for(const template of availableTemplates)for(const color of template.palettes){
    await save(a,{...docA,appearance:{variant:template.id,color}});await successfulCommand(a,'publish',{variant:'pro'});
    for(const width of [360,768,1440]){await pn.setViewportSize({width,height:1000});await pn.goto(origin+'/p-pro/'+slugA);await expect(pn.locator(`[data-template="${template.id}"]`)).toHaveAttribute('data-palette',color);assert.equal(await pn.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.equal((await new AxeBuilder({page:pn}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations.length,0);ui++;}
  }pass('all three templates and fifteen palettes on live immutable publication, responsive and axe');
  state=await rpc(a,'publication_status');const stale={epoch:state.epoch,licenseVersion:state.licenseVersion,revision:(await rpc(a,'site_get')).draft.revision,publicationId:state.publication.id};await pa.reload();await pa.getByRole('button',{name:'Wycofaj publikację',exact:true}).click();await expect(pa.getByText('Brak aktywnej publikacji.',{exact:true})).toBeVisible();ui++;
  assert.equal((await command(a,'publish',{...stale,variant:'pro'})).error?.code,'40001');assert.equal((await cn.request.get(origin+'/p-pro/'+slugA)).status(),404);assert.equal((await cn.request.get(origin+publicMedia)).status(),404);assert.equal((await ca.request.get(origin+'/app/api/publication/qr')).status(),404);assert.equal((await command(a,'reserve',{slug:slugA+'x'})).data.error,'slug_locked');pass('withdraw invalidates old CAS, pages, media, redirects and QR, while keeping slug immutable');
  await pa.getByRole('button',{name:`Przywróć wersję ${originalPublication.publication_number} do draftu`,exact:true}).click();await expect(pa.getByText('Przywrócono draft. Wymaga osobnej publikacji.',{exact:true})).toBeVisible();assert.equal(await rpc(anon,'site_current_publication',{p_site_id:siteA.id}),null);await pa.locator('#publication-variant').selectOption('free');await pa.getByRole('button',{name:'Opublikuj',exact:true}).click();await expect(pa.getByRole('region',{name:'Adres i kod QR'})).toBeVisible();assert.ok((await cn.request.get(origin+'/p/'+slugA)).ok());ui++;pass('real UI restore affects only draft; explicit FREE republish restores a real page');
  const finalHistory=await rpc(a,'site_history',{p_site_id:siteA.id,p_limit:50});assert.deepEqual(finalHistory.find(p=>p.id===originalPublication.id),originalPublication);assert.ok(Number(isolatedSql('select count(*) from site_data.publication_audit;'))>=4);pass('original snapshot remains byte-for-byte unchanged and operator activity is audited');
  console.log(`MS-07-01 isolated: ${api} API groups, ${ui} UI checks PASS; controlled real confirmed A/B, anonymous HTTP, PostgreSQL and R2`);
  await a.auth.signOut({scope:'local'});await b.auth.signOut({scope:'local'});
}catch(error){console.error(error instanceof Error?error.message:'Publication suite failed');process.exitCode=1;}
finally{for(const context of contexts)await context.close();if(browser)await browser.close();try{process.kill(-server.pid,'SIGTERM');}catch{server.kill();}}
