import assert from 'node:assert/strict';
import {chromium,expect} from '@playwright/test';
import {createServerClient} from '@supabase/ssr';
import AxeBuilder from '@axe-core/playwright';
import {PhotonImage} from '@cf-wasm/photon';
import {minimalExample} from '../src/page-engine/examples.ts';
import {availableTemplates} from '../src/page-engine/appearance.mjs';
import {fieldsFrom} from '../src/features/builder/model.ts';
import {setTimeout as delay} from 'node:timers/promises';
import {cycleRpc,prepareAddress} from './publish-support.mjs';

async function saveUI(page){const response=page.waitForResponse(r=>r.request().method()==='PUT'&&new URL(r.url()).pathname==='/app/api/builder');await page.getByRole('button',{name:'Zapisz wersję roboczą',exact:true}).click();const saved=await response;await saved.finished();await expect(page.getByRole('button',{name:'Zapisz wersję roboczą',exact:true})).toBeEnabled();return saved;}

export function syntheticImages(){
  const image=new PhotonImage(new Uint8Array(64*48*4).map((_,i)=>i%4===3?255:i%251),64,48);
  try{const jpeg=Buffer.from(image.get_bytes_jpeg(85)),metadata=Buffer.from('Exif\0\0GPS-SYNTHETIC-CONTROL'),marker=Buffer.from([255,216,255,225,0,metadata.length+2]);return {png:Buffer.from(image.get_bytes()),jpeg:Buffer.concat([marker,metadata,jpeg.subarray(2)]),webp:Buffer.from(image.get_bytes_webp())};}finally{image.free();}
}
// Real Next routes + real Auth/RLS/R2 (local workerd in CI, remote R2 on PREVIEW).
// No request interception, screenshots, trace, mocked storage or forged tokens.
export async function runBuilderBrowser(a,b,{origin,url,key,hosted=false,onApiComplete=()=>{},limits=true,secondaryOrigin,seedPending,grantPro}){
  const browser=await chromium.launch({headless:!hosted}),contexts=[];let api=0,ui=0,stage='setup';
  const rpc=async(sdk,name,args={})=>{const r=await cycleRpc(sdk,name,args);assert.ok(!r.error,`Builder RPC ${name} failed`);return r.data;};
  async function context(sdk){const c=await browser.newContext({viewport:{width:1440,height:1000}});contexts.push(c);if(sdk){const jar=new Map(),ssr=createServerClient(url,key,{cookies:{getAll:()=>[...jar].map(([name,value])=>({name,value})),setAll:values=>values.forEach(v=>jar.set(v.name,v.value))}});const {data:{session}}=await sdk.auth.getSession();assert.ok(session);assert.equal((await ssr.auth.setSession({access_token:session.access_token,refresh_token:session.refresh_token})).error,null);await c.addCookies([...jar].map(([name,value])=>({name,value,url:origin,httpOnly:true,secure:hosted,sameSite:'Lax'})));}return c;}
  const images=syntheticImages();
  let ca,cb,cn,originalA,originalB,history,publication,created=[],cleanupOriginal,historyB,publicationB;
  try{
    originalA=await rpc(a,'site_get');originalB=await rpc(b,'site_get');
    historyB=originalB?await rpc(b,'site_history',{p_site_id:originalB.site.id,p_limit:50}):[];
    publicationB=originalB?await rpc(b,'site_current_publication',{p_site_id:originalB.site.id}):null;
    if(hosted){assert.equal(originalA,null,'Hosted creation test requires controlled A without a page');assert.ok(!originalB||/^MS-/.test(originalB.draft.payload.business?.name??''),'Controlled synthetic B required');}
    ca=await context(a);cb=await context(b);cn=await context();
    const pa=await ca.newPage(),pb=await cb.newPage(),pn=await cn.newPage();
    pa.on('dialog',d=>d.accept());
    if(hosted){stage='normal-access-sign-in';console.log('Complete normal Cloudflare Access in each of the three test windows (A, B, anon). No credentials in chat.');for(const p of [pa,pb,pn]){await p.goto(origin+'/logowanie');await p.waitForURL(u=>u.origin===origin,{timeout:300000});}}
    stage='hosted-api';
    const request=(c,path,method='get',data,headers={})=>c.request[method](origin+path,{...(data!==undefined?{data}:{}),headers:{...(method==='get'?{}:{origin}),...headers}});
    await pa.goto(origin+'/app/edytuj');await pa.reload();assert.equal(await rpc(a,'site_get'),null);ui++;
    await expect(pa.getByRole('heading',{name:'Dodaj stronę',exact:true})).toBeVisible();
    await expect(pa.getByRole('button',{name:'Dalej',exact:true})).toBeEnabled();await pa.getByRole('button',{name:'Dalej',exact:true}).focus();await pa.keyboard.press('Enter');await expect(pa.getByRole('heading',{name:'2. Oferta'})).toBeFocused();
    await pa.getByRole('button',{name:'Wstecz',exact:true}).focus();await pa.keyboard.press('Enter');await expect(pa.getByRole('heading',{name:'1. Działalność'})).toBeFocused();assert.equal(await rpc(a,'site_get'),null);ui++;
    for(const path of ['/app/api/media','/app/api/builder']){const denied=await request(cn,path,path.endsWith('builder')?'put':'get',path.endsWith('builder')?{}:undefined);assert.equal(denied.status(),401);}api++;
    const foreign=await request(ca,'/app/api/media','post',images.png,{'content-type':'image/png',origin:'https://untrusted.invalid'});assert.equal(foreign.status(),403);assert.equal((await request(ca,'/app/api/media')).ok(),true);api++;
    const spoof=await a.rpc('media_mutate',{p_op:'reserve'});assert.equal(spoof.error?.code,'42501');api++;
    stage='private-hosted-ui:initial-create';
    // A real UI upload can precede the first page. It must not create one.
    await pa.getByRole('button',{name:'3. Materiały',exact:true}).click();
    await pa.getByLabel('Zdjęcie główne',{exact:true}).setInputFiles({name:'synthetic.jpg',mimeType:'image/jpeg',buffer:images.jpeg});
    await expect(pa.getByText('Plik gotowy. Zapisz wersję roboczą, aby zapamiętać wybór.',{exact:true})).toBeVisible();
    const hero=(await (await request(ca,'/app/api/media')).json()).items[0];created.push({context:ca,id:hero.id});assert.equal(await rpc(a,'site_get'),null);ui++;
    await pa.getByRole('button',{name:'1. Działalność',exact:true}).click();
    // First partial save through actual UI and then retry directly with stale zero.
    await pa.getByLabel('Nazwa działalności',{exact:true}).fill('MS-05-01 syntetyczna pracownia');
    await saveUI(pa);
    await expect(pa.getByText('Zapisano wersję roboczą. Nie opublikowano strony.',{exact:true})).toBeVisible();
    await expect(pa.getByRole('region',{name:'Brakujące dane'})).toContainText('Zdjęcie główne');
    await pa.reload();await expect(pa.getByLabel('Nazwa działalności',{exact:true})).toHaveValue('MS-05-01 syntetyczna pracownia');ui++;
    let owned=await rpc(a,'site_get');assert.ok(owned);assert.equal(owned.site.active_publication_id,null);const site=owned.site.id;
    stage='hosted-api';
    const invalid=await request(ca,'/app/api/builder','put',{revision:owned.draft.revision,fields:{owner_id:originalB?.site.owner_id??crypto.randomUUID()}});assert.equal(invalid.status(),422);
    const staleZero=await a.rpc('builder_save',{p_expected_revision:0,p_payload:{}});assert.equal(staleZero.error?.code,'40001');assert.equal((await rpc(a,'site_get')).site.id,site);api++;
    const departure=await ca.newPage();let warned=false;departure.on('dialog',d=>{warned=true;void d.dismiss();});await departure.goto(origin+'/app/edytuj');
    await departure.getByLabel('Nazwa działalności',{exact:true}).fill('MS-05-01 niezapisana nazwa');await expect(departure.getByText('Niezapisane zmiany',{exact:true})).toBeVisible();await departure.getByRole('link',{name:'Wróć do Mojej strony',exact:true}).click();
    assert.ok(warned,'Leaving a dirty editor must warn');await expect(departure).toHaveURL(origin+'/app/edytuj');await expect(departure.getByLabel('Nazwa działalności',{exact:true})).toHaveValue('MS-05-01 niezapisana nazwa');assert.deepEqual(await rpc(a,'site_get'),owned);await departure.close();ui++;
    const upload=async(c,bytes,mime)=>{const r=await request(c,'/app/api/media','post',Buffer.from(bytes),{'content-type':mime});assert.equal(r.status(),201,'Real upload failed');const item=await r.json();created.push({context:c,id:item.id});return item;};
    const logo=await upload(ca,images.png,'image/png'),webp=await upload(ca,images.webp,'image/webp');api+=3;
    const read=await request(ca,'/app/api/media/'+hero.id);assert.equal(read.status(),200);assert.equal(read.headers()['content-type'],'image/jpeg');assert.ok(read.headers()['cache-control'].includes('no-store'));assert.equal(read.headers()['x-content-type-options'],'nosniff');const clean=await read.body();assert.ok(images.jpeg.includes(Buffer.from('GPS'))&&!clean.includes(Buffer.from('Exif'))&&!clean.includes(Buffer.from('GPS')));api++;
    for(const c of [cb,cn]){const r=await request(c,'/app/api/media/'+hero.id);assert.ok([401,404].includes(r.status()));const d=await request(c,'/app/api/media/'+hero.id,'delete');assert.ok([401,404].includes(d.status()));}api++;
    const attack=structuredClone(minimalExample);attack.hero={asset:'media:'+hero.id,alt:'Obraz syntetyczny'};
    if(!originalB){await rpc(b,'site_create');}let bOwned=await rpc(b,'site_get');
    const denied=await b.rpc('site_save_draft',{p_site_id:bOwned.site.id,p_expected_revision:bOwned.draft.revision,p_format_version:1,p_payload:attack});assert.equal(denied.error?.code,'22023');
    const bFields={...fieldsFrom(bOwned.draft.payload),heroAsset:'media:'+hero.id,heroAlt:'Foreign reference must be rejected'};
    assert.equal((await request(cb,'/app/api/builder','put',{revision:bOwned.draft.revision,fields:bFields})).status(),422);assert.deepEqual(await rpc(b,'site_get'),bOwned);api++;
    attack.hero.asset='media:'+crypto.randomUUID();owned=await rpc(a,'site_get');assert.equal((await a.rpc('site_save_draft',{p_site_id:site,p_expected_revision:owned.draft.revision,p_format_version:1,p_payload:attack})).error?.code,'22023');api++;
    const ownFields=fieldsFrom(owned.draft.payload);
    assert.equal((await request(ca,'/app/api/builder','put',{revision:owned.draft.revision,fields:ownFields},{origin:'https://untrusted.invalid'})).status(),403);
    assert.equal((await request(ca,'/app/api/builder','put',{revision:owned.draft.revision,fields:{...ownFields,variant:'elite',color:'lime'}})).status(),422);assert.deepEqual(await rpc(a,'site_get'),owned);api++;
    const bads=[[images.png,'image/jpeg'],[Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'),'image/svg+xml'],[images.jpeg.subarray(0,35),'image/jpeg'],[Buffer.from('MZ executable'),'image/png'],[Buffer.alloc(5242881),'image/png']];
    for(const [bytes,mime] of bads){const r=await request(ca,'/app/api/media','post',bytes,{'content-type':mime});assert.ok([413,422].includes(r.status()),'Bad image must be rejected');api++;}
    const oversized=Buffer.from(images.png);oversized.writeUInt32BE(20000001,16);assert.equal((await request(ca,'/app/api/media','post',oversized,{'content-type':'image/png'})).status(),422);api++;
    const burst=await Promise.all(Array.from({length:12},(_,i)=>ca.request.post((secondaryOrigin&&i%2?secondaryOrigin:origin)+'/app/api/media',{headers:{origin,'content-type':'image/png'},data:images.png})));assert.ok(burst.some(r=>r.status()===429));assert.ok(burst.every(r=>[201,429].includes(r.status())));assert.equal(burst.filter(r=>r.status()===201).length,1,'One remaining attempt must be shared across both instances');for(const r of burst)if(r.status()===201){const id=(await r.json()).id;created.push({context:ca,id});assert.equal((await request(ca,'/app/api/media/'+id)).status(),200);}api++;
    // No ready records survive a failed object upload. Failed formats have been cleaned.
    const inventory=(await (await request(ca,'/app/api/media')).json()).items;assert.ok(inventory.every(m=>m.state==='ready'));api++;
    stage='private-hosted-ui';
    // Fill the complete document through the five real steps, using uploaded files.
    await pa.reload();await pa.getByLabel('Krótki opis',{exact:true}).fill('Syntetyczna oferta do testu kreatora.');
    await pa.getByRole('button',{name:'Dalej',exact:true}).click();await expect(pa.getByRole('heading',{name:'2. Oferta'})).toBeFocused();
    for(let i=1;i<=2;i++){await pa.getByRole('button',{name:'Dodaj usługę',exact:true}).click();await pa.getByLabel('Nazwa usługi '+i,{exact:true}).fill('Usługa testowa '+i);await pa.getByLabel('Opis usługi '+i,{exact:true}).fill('Opis syntetyczny '+i);}
    await pa.getByRole('button',{name:'Dalej',exact:true}).click();
    const selects=pa.getByLabel('Wybierz zapisany plik',{exact:true});await selects.nth(0).selectOption('media:'+hero.id);await selects.nth(1).selectOption('media:'+logo.id);
    await pa.getByLabel('Opis zdjęcia głównego',{exact:true}).fill('Syntetyczne zdjęcie główne');await pa.getByLabel('Opis logo (opcjonalnie)',{exact:true}).fill('');
    await pa.getByRole('button',{name:'Dalej',exact:true}).click();await pa.getByLabel('E-mail kontaktowy',{exact:true}).fill('synthetic@example.test');
    await pa.getByRole('button',{name:'Dalej',exact:true}).click();ui++;
    for(const t of availableTemplates){await pa.getByLabel('Szablon',{exact:true}).selectOption(t.id);await expect(pa.getByLabel('Kolorystyka',{exact:true})).toHaveValue(t.defaultPalette);await saveUI(pa);await expect(pa.getByText('Zapisano wersję roboczą. Nie opublikowano strony.',{exact:true})).toBeVisible();await pa.reload();await pa.getByRole('button',{name:'5. Wygląd i podgląd',exact:true}).click();await expect(pa.getByLabel('Szablon',{exact:true})).toHaveValue(t.id);const preview=await ca.newPage();await preview.goto(origin+'/app/podglad?source=draft');await expect(preview.locator(`[data-template="${t.id}"]`)).toHaveAttribute('data-palette',t.defaultPalette);const img=preview.getByAltText('Syntetyczne zdjęcie główne',{exact:true});await expect(img).toBeVisible();await expect.poll(()=>img.evaluate(n=>n.complete&&n.naturalWidth===64)).toBe(true);await preview.close();const dash=await ca.newPage();await dash.goto(origin+'/app');await expect(dash.frameLocator('iframe').locator(`[data-template="${t.id}"]`)).toBeVisible();await expect.poll(()=>dash.frameLocator('iframe').getByAltText('Syntetyczne zdjęcie główne',{exact:true}).evaluate(n=>n.complete&&n.naturalWidth===64)).toBe(true);await dash.close();ui++;}
    owned=await rpc(a,'site_get');
    const optional={...owned.draft.payload,pricing:[{serviceIndex:0,amount:12300,currency:'PLN'}],gallery:[{asset:'media:'+hero.id,alt:'Syntetyczna galeria zachowana'}]};
    await rpc(a,'site_save_draft',{p_site_id:site,p_expected_revision:owned.draft.revision,p_format_version:1,p_payload:optional});
    await pa.goto(origin+'/app/edytuj?step=1');await pa.getByRole('button',{name:'Przesuń usługę 1 w dół',exact:true}).click();await saveUI(pa);await expect(pa.getByText('Zapisano wersję roboczą. Nie opublikowano strony.',{exact:true})).toBeVisible();
    owned=await rpc(a,'site_get');assert.equal(owned.draft.payload.pricing[0].serviceIndex,1);assert.deepEqual(owned.draft.payload.gallery,optional.gallery);ui++;
    await pa.getByRole('button',{name:'Usuń usługę 2',exact:true}).click();await saveUI(pa);await expect(pa.locator('#builder-form').getByRole('alert')).toContainText('powiązanej z cennikiem');assert.deepEqual(await rpc(a,'site_get'),owned);await pa.reload();ui++;
    cleanupOriginal=owned.draft.payload;
    history=await rpc(a,'site_history',{p_site_id:site,p_limit:50});publication=await rpc(a,'site_current_publication',{p_site_id:site});
    assert.deepEqual(history,[],'Draft saves must not create snapshots');assert.equal(publication,null,'Draft saves must not activate a publication');api++;
    if(!hosted){assert.ok(url==='http://127.0.0.1:54321');assert.ok(grantPro,'Existing gallery/pricing need a genuine isolated operator grant');await grantPro(a);await prepareAddress(a);await rpc(a,'site_publish',{p_site_id:site,p_expected_revision:owned.draft.revision});publication=await rpc(a,'site_current_publication',{p_site_id:site});history=await rpc(a,'site_history',{p_site_id:site,p_limit:50});api++;}
    assert.equal((await request(ca,'/app/api/media/'+hero.id,'delete')).status(),409);api++;
    await pa.getByRole('button',{name:'3. Materiały',exact:true}).click();await pa.getByLabel('Wybierz zapisany plik',{exact:true}).nth(1).selectOption('');await saveUI(pa);await expect(pa.getByText('Zapisano wersję roboczą. Nie opublikowano strony.',{exact:true})).toBeVisible();assert.equal((await rpc(a,'site_get')).draft.payload.logo,undefined);ui++;
    if(!hosted){assert.equal((await request(ca,'/app/api/media/'+logo.id,'delete')).status(),409);api++;}
    // Snapshot persists while draft replaces media and edits content. No hosted publication operations.
    await pa.getByRole('button',{name:'3. Materiały',exact:true}).click();await pa.getByLabel('Wybierz zapisany plik',{exact:true}).nth(0).selectOption('media:'+webp.id);await saveUI(pa);await expect(pa.getByText('Zapisano wersję roboczą. Nie opublikowano strony.',{exact:true})).toBeVisible();
    if(!hosted){assert.equal((await request(ca,'/app/api/media/'+hero.id,'delete')).status(),409);const publicMedia=await cn.request.get(origin+'/api/media/current/'+site+'/'+hero.id);assert.equal(publicMedia.status(),200);assert.equal((await cn.request.get(origin+'/api/media/current/'+site+'/'+webp.id)).status(),404);api++;}
    assert.deepEqual(await rpc(a,'site_history',{p_site_id:site,p_limit:50}),history);assert.deepEqual(await rpc(a,'site_current_publication',{p_site_id:site}),publication);api++;
    // Stale genuine editor vs another editor and vs dashboard appearance.
    const second=await ca.newPage();await second.goto(origin+'/app/edytuj');await pa.getByRole('button',{name:'1. Działalność',exact:true}).click();await pa.getByLabel('Nazwa działalności',{exact:true}).fill('MS-05-01 nowszy zapis');await saveUI(pa);await expect(pa.getByText('Zapisano wersję roboczą. Nie opublikowano strony.',{exact:true})).toBeVisible();await second.getByLabel('Nazwa działalności',{exact:true}).fill('MS-05-01 stary zapis');await saveUI(second);await expect(second.locator('#builder-form').getByRole('alert')).toContainText('nowsza wersja');await expect(second.getByLabel('Nazwa działalności',{exact:true})).toHaveValue('MS-05-01 stary zapis');ui++;
    await second.close();await pa.getByRole('button',{name:'1. Działalność',exact:true}).click();await pa.getByLabel('Krótki opis',{exact:true}).fill('Zachowany tekst po konflikcie');const dashboard=await ca.newPage();await dashboard.goto(origin+'/app');await dashboard.getByLabel('Szablon',{exact:true}).selectOption('power');await dashboard.getByLabel('Limonka',{exact:true}).check();await dashboard.getByRole('button',{name:'Zapisz wygląd',exact:true}).click();await expect(dashboard.getByText('Zapisano wygląd wersji roboczej. Publikacja nie została zmieniona.',{exact:true})).toBeVisible();await pa.getByRole('button',{name:'1. Działalność',exact:true}).click();await expect(pa.getByLabel('Krótki opis',{exact:true})).toHaveValue('Zachowany tekst po konflikcie');await saveUI(pa);await expect(pa.locator('#builder-form').getByRole('alert')).toContainText('nowsza wersja');await expect(pa.getByLabel('Krótki opis',{exact:true})).toHaveValue('Zachowany tekst po konflikcie');ui++;await dashboard.close();
    await pa.reload();
    for(const width of [360,768,1440]){await pa.setViewportSize({width,height:1000});for(let i=0;i<5;i++){await pa.getByRole('button',{name:`${i+1}. ${['Działalność','Oferta','Materiały','Kontakt','Wygląd i podgląd'][i]}`,exact:true}).click();assert.equal(await pa.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`Builder overflow ${width}/${i}`);const axe=await new AxeBuilder({page:pa}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();assert.equal(axe.violations.length,0,`Builder axe ${width}/${i}`);ui++;}}
    const beforeGet=await rpc(a,'site_get');await pb.goto(origin+'/app/edytuj?owner='+beforeGet.site.owner_id);await expect(pb.getByLabel('Nazwa działalności',{exact:true})).not.toHaveValue(beforeGet.draft.payload.business.name);assert.deepEqual(await rpc(a,'site_get'),beforeGet);api++;
    if(limits){stage='storage-limit';console.log('Builder: testing distributed rate and 20-file quota using synthetic B uploads.');for(let batch=0;batch<2;batch++){if(batch)await delay(61000);for(let i=0;i<10;i++)await upload(cb,images.png,'image/png');}await delay(61000);assert.equal((await request(cb,'/app/api/media','post',images.png,{'content-type':'image/png'})).status(),429);api++;}
    stage='20mp-upload';
    const largePixels=new Uint8Array(5000*4000*4);for(let i=3;i<largePixels.length;i+=4)largePixels[i]=255;
    const largeImage=new PhotonImage(largePixels,5000,4000);let largeBytes;try{largeBytes=largeImage.get_bytes();}finally{largeImage.free();}
    const large=await upload(ca,largeBytes,'image/png');assert.equal(large.width,5000);assert.equal(large.height,4000);assert.equal((await request(ca,'/app/api/media/'+large.id)).status(),200);api++;
    if(!hosted){
      stage='interrupted-requests';
      // Only isolated ordinary Auth cookies, in memory. Never export Access.
      const cookie=(await ca.cookies()).map(c=>c.name+'='+c.value).join(';'),initialFiles=await rpc(a,'media_list'),controller=new AbortController();let stream;
      const body=new ReadableStream({start(c){stream=c;c.enqueue(images.png.subarray(0,8));}});
      const interrupted=fetch(origin+'/app/api/media',{method:'POST',headers:{origin,cookie,'content-type':'image/png'},body,duplex:'half',signal:controller.signal}).catch(()=>null);
      await delay(300);controller.abort();try{stream.close();}catch{}await interrupted;await delay(300);
      const interruptedFiles=(await rpc(a,'media_list')).filter(m=>!initialFiles.some(old=>old.id===m.id));assert.ok(interruptedFiles.every(m=>m.state!=='ready'),'An incomplete raster must not become ready');for(const m of interruptedFiles)await request(ca,'/app/api/media/'+m.id,'delete');api++;
      assert.equal(typeof seedPending,'function','Pending fixture must be configured for isolated CI');const pendingId=await seedPending();
      const current=await rpc(a,'site_get'),pendingDoc={...current.draft.payload,hero:{asset:'media:'+pendingId,alt:'Pending must be rejected'}};
      assert.equal((await a.rpc('site_save_draft',{p_site_id:site,p_expected_revision:current.draft.revision,p_format_version:1,p_payload:pendingDoc})).error?.code,'22023');
      assert.equal((await request(ca,'/app/api/builder','put',{revision:current.draft.revision,fields:{...fieldsFrom(current.draft.payload),heroAsset:'media:'+pendingId,heroAlt:'Pending must be rejected'}})).status(),422);
      assert.equal((await request(ca,'/app/api/media/'+pendingId,'delete')).status(),200);assert.deepEqual(await rpc(a,'site_get'),current);api++;
      const stop=new AbortController(),partial=new ReadableStream({start(c){c.enqueue(Buffer.from('{"revision":'+current.draft.revision+',"fields":'));}}),saveRequest=fetch(origin+'/app/api/builder',{method:'PUT',headers:{origin,cookie,'content-type':'application/json'},body:partial,duplex:'half',signal:stop.signal}).catch(()=>null);await delay(300);stop.abort();await saveRequest;assert.deepEqual(await rpc(a,'site_get'),current);api++;
      const race=await Promise.all([a.rpc('builder_save',{p_expected_revision:current.draft.revision,p_payload:current.draft.payload}),a.rpc('builder_save',{p_expected_revision:current.draft.revision,p_payload:current.draft.payload})]);assert.equal(race.filter(r=>!r.error).length,1);assert.equal(race.filter(r=>r.error?.code==='40001').length,1);api++;
    }
    if(originalB){assert.deepEqual(await rpc(b,'site_get'),originalB);assert.deepEqual(await rpc(b,'site_history',{p_site_id:originalB.site.id,p_limit:50}),historyB);assert.deepEqual(await rpc(b,'site_current_publication',{p_site_id:originalB.site.id}),publicationB);api++;}
    assert.deepEqual(await rpc(a,'site_history',{p_site_id:site,p_limit:50}),history);assert.deepEqual(await rpc(a,'site_current_publication',{p_site_id:site}),publication);api++;
    onApiComplete(api);stage='done';console.log(`Builder: ${api} API groups and ${ui} private UI checks passed (${hosted?'hosted':'isolated'})`);return {api,ui};
  }catch(e){if(hosted){const safe=new Error('Builder hosted test failed; details withheld');safe.safeStage=stage;safe.apiCount=api;safe.uiCount=ui;throw safe;}throw e;}
  finally{
    // Preserve all snapshots. Only restore initial/last valid draft and delete
    // truly unreferenced test files through normal authorized APIs.
    if(ca&&cleanupOriginal){try{const current=await rpc(a,'site_get');await rpc(a,'site_save_draft',{p_site_id:current.site.id,p_expected_revision:current.draft.revision,p_format_version:1,p_payload:cleanupOriginal});}catch{}}
    for(const entry of created){try{await entry.context.request.delete(origin+'/app/api/media/'+entry.id,{headers:{origin}});}catch{}}
    for(const c of contexts)await c.close();await browser.close();
  }
}
