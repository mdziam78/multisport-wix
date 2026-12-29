import assert from 'node:assert/strict';
import {chromium,expect} from '@playwright/test';
import {createServerClient} from '@supabase/ssr';
import {cycleRpc,prepareAddress} from './publish-support.mjs';

export async function runPowerBrowser(a,b,{origin,url,key,empty=false}) {
  const browser=await chromium.launch(), contexts=[];
  const rpc=async(sdk,name,args={})=>{const r=await cycleRpc(sdk,name,args);assert.ok(!r.error,`POWER browser RPC ${name} failed`);return r.data;};
  async function context(sdk,options={}) {
    const jar=new Map(),ssr=createServerClient(url,key,{cookies:{getAll:()=>[...jar].map(([name,value])=>({name,value})),setAll:values=>values.forEach(c=>jar.set(c.name,c.value))}});
    const {data:{session}}=await sdk.auth.getSession();assert.ok(session);
    assert.equal((await ssr.auth.setSession({access_token:session.access_token,refresh_token:session.refresh_token})).error,null);
    const c=await browser.newContext(options);contexts.push(c);
    await c.addCookies([...jar].map(([name,value])=>({name,value,url:origin,httpOnly:true,secure:origin.startsWith('https:'),sameSite:'Lax'})));return c;
  }
  let count=0;
  try {
    const ca=await context(a), cb=await context(b), pa=await ca.newPage(), pb=await cb.newPage();
    await pa.goto(origin+'/app');
    if(empty) {
      await expect(pa.getByRole('button',{name:'Zapisz wygląd',exact:true})).toHaveCount(0);
      assert.equal(await rpc(a,'site_get'),null);return {count:1};
    }
    const before=await rpc(a,'site_get'), publication=await rpc(a,'site_current_publication',{p_site_id:before.site.id});
    assert.ok(before?.draft.payload.business.name.startsWith('MS-06-01 '));
    assert.deepEqual(await pa.getByLabel('Szablon',{exact:true}).locator('option:not([disabled])').allTextContents(),['POWER','BALANCE','ELITE']);
    await pa.getByLabel('Szablon',{exact:true}).selectOption('power');await pa.getByLabel('Niebieski',{exact:true}).check();
    await pa.getByLabel('Niebieski',{exact:true}).focus();await pa.keyboard.press('ArrowRight');
    await expect(pa.getByLabel('Fiolet',{exact:true})).toBeChecked();
    await pa.keyboard.press('ArrowLeft');await expect(pa.getByLabel('Niebieski',{exact:true})).toBeChecked();
    await expect(pa.getByText('Niezapisane ustawienia. Zapisz wygląd, aby zaktualizować podgląd.',{exact:true})).toBeVisible();
    assert.deepEqual(await rpc(a,'site_get'),before);count++;
    const preview=await ca.newPage();
    for(const [id,name] of [['blue','Niebieski'],['lime','Limonka'],['violet','Fiolet'],['coral','Koral'],['graphite','Grafit']]) {
      await pa.getByLabel(name,{exact:true}).check();await pa.getByRole('button',{name:'Zapisz wygląd',exact:true}).click();
      await expect(pa.getByText('Zapisano wygląd wersji roboczej. Publikacja nie została zmieniona.',{exact:true})).toBeVisible();
      await pa.reload();await expect(pa.getByText(`Zapisany wygląd: POWER · ${name}`,{exact:true})).toBeVisible();
      await expect(pa.frameLocator('iframe').locator('[data-template="power"]')).toHaveAttribute('data-palette',id);
      await expect(pa.frameLocator('iframe').getByRole('heading',{level:1})).toHaveText(before.draft.payload.business.name);
      await preview.goto(origin+'/app/podglad?source=draft');
      await expect(preview.locator('[data-template="power"]')).toHaveAttribute('data-palette',id);
      await expect(preview.getByRole('heading',{level:1})).toHaveText(before.draft.payload.business.name);
      const after=await rpc(a,'site_get');
      assert.deepEqual(after.draft.payload,{...before.draft.payload,appearance:{variant:'power',color:id}});
      assert.equal(after.site.owner_id,before.site.owner_id);
      assert.deepEqual(await rpc(a,'site_current_publication',{p_site_id:before.site.id}),publication);count++;
    }
    await preview.goto(origin+'/app/podglad?source=published');
    if(publication?.payload.appearance.variant==='power')await expect(preview.locator('[data-template="power"]')).toHaveAttribute('data-palette',publication.payload.appearance.color);
    else await expect(preview.locator('[data-template="power"]')).toHaveCount(0);count++;
    // Stale genuine browser form must not overwrite a newer appearance.
    const second=await ca.newPage();await second.goto(origin+'/app');
    await second.getByLabel('Limonka',{exact:true}).check();await second.getByRole('button',{name:'Zapisz wygląd',exact:true}).click();
    await expect(second.getByText('Zapisany wygląd: POWER · Limonka',{exact:true})).toBeVisible();
    const newer=await rpc(a,'site_get');
    await pa.getByLabel('Koral',{exact:true}).check();await pa.getByRole('button',{name:'Zapisz wygląd',exact:true}).click();
    await expect(pa.locator('main').getByRole('alert')).toContainText('Strona została zmieniona.');
    assert.deepEqual(await rpc(a,'site_get'),newer);count++;
    const other=await rpc(b,'site_get');await pb.goto(origin+'/app');
    await pb.getByLabel('Szablon',{exact:true}).selectOption('power');
    await pb.evaluate(owner=>{const input=document.createElement('input');input.type='hidden';input.name='owner_id';input.value=owner;document.querySelector('form:has(select)')?.append(input);},before.site.owner_id);
    await pb.getByRole('button',{name:'Zapisz wygląd',exact:true}).click();
    await expect(pb.locator('main').getByRole('alert')).toContainText('Wybierz dostępny szablon');
    assert.deepEqual(await rpc(b,'site_get'),other);assert.deepEqual(await rpc(a,'site_get'),newer);count++;
    // Send an actual native multipart POST, with genuine B cookies and the
    // framework-generated bound action fields. Browser fetch interception is
    // not evidence that a forbidden Origin reached the server unchanged.
    const csrf=await context(b,{javaScriptEnabled:false}), csrfPage=await csrf.newPage();
    await csrfPage.goto(origin+'/app');
    const hidden=await csrfPage.locator('form:has(select) input[type=hidden]').evaluateAll(nodes=>Object.fromEntries(nodes.map(n=>[n.name,n.value])));
    const denied=await csrf.request.post(origin+'/app',{headers:{origin:'https://untrusted.invalid'},multipart:{...hidden,variant:'power',color:'lime',revision:String(other.draft.revision)}});
    assert.equal(denied.status(),500);
    assert.deepEqual(await rpc(b,'site_get'),other);assert.deepEqual(await rpc(a,'site_get'),newer);count++;
    // Persisted POWER document is publishable through the existing explicit
    // operation; switching its palette afterward leaves that snapshot intact.
    await prepareAddress(a);
    const snapshot=await rpc(a,'site_publish',{p_site_id:before.site.id,p_expected_revision:newer.draft.revision});
    await second.reload();await second.getByLabel('Fiolet',{exact:true}).check();await second.getByRole('button',{name:'Zapisz wygląd',exact:true}).click();
    await expect(second.getByText('Zapisany wygląd: POWER · Fiolet',{exact:true})).toBeVisible();
    await preview.goto(origin+'/app/podglad?source=published');await expect(preview.locator('[data-template="power"]')).toHaveAttribute('data-palette','lime');
    const projection={...snapshot};delete projection.source_draft_revision;
    assert.deepEqual(await rpc(a,'site_current_publication',{p_site_id:before.site.id}),projection);
    count++;
    console.log(`POWER actual Next appearance: ${count} checks passed`);return {count};
  } finally {for(const c of contexts)await c.close();await browser.close();}
}
