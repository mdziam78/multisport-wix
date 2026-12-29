import assert from 'node:assert/strict';
import {chromium,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {createServerClient} from '@supabase/ssr';
import {cycleRpc,prepareAddress} from './publish-support.mjs';

// Real confirmed owner sessions from the isolated Auth flow. No token minting.
export async function runEliteBrowser(a,b,{origin,url,key}) {
  const browser=await chromium.launch(), contexts=[];
  const rpc=async(sdk,name,args={})=>{const r=await cycleRpc(sdk,name,args);assert.ok(!r.error,`ELITE RPC ${name} failed`);return r.data;};
  async function context(sdk,options={}) {
    const jar=new Map(),ssr=createServerClient(url,key,{cookies:{getAll:()=>[...jar].map(([name,value])=>({name,value})),setAll:values=>values.forEach(c=>jar.set(c.name,c.value))}});
    const {data:{session}}=await sdk.auth.getSession();assert.ok(session);
    assert.equal((await ssr.auth.setSession({access_token:session.access_token,refresh_token:session.refresh_token})).error,null);
    const c=await browser.newContext(options);contexts.push(c);
    await c.addCookies([...jar].map(([name,value])=>({name,value,url:origin,httpOnly:true,secure:origin.startsWith('https:'),sameSite:'Lax'})));return c;
  }
  let count=0;
  try {
    const ca=await context(a), cb=await context(b), pa=await ca.newPage(), pb=await cb.newPage(), preview=await ca.newPage();
    const before=await rpc(a,'site_get'), other=await rpc(b,'site_get');
    assert.equal(before.draft.payload.appearance.variant,'power');
    const history=await rpc(a,'site_history',{p_site_id:before.site.id,p_limit:50});
    const publication=await rpc(a,'site_current_publication',{p_site_id:before.site.id});
    await pa.goto(origin+'/app');
    await pa.getByLabel('Niebieski',{exact:true}).check();
    await expect(pa.getByText('Niezapisane ustawienia. Zapisz wygląd, aby zaktualizować podgląd.',{exact:true})).toBeVisible();
    await pa.getByLabel('Szablon',{exact:true}).focus();await pa.keyboard.press('ArrowDown');await pa.keyboard.press('ArrowDown');
    await expect(pa.getByLabel('Szablon',{exact:true})).toHaveValue('elite');
    await expect(pa.getByLabel('Złoto',{exact:true})).toBeChecked();
    await expect(pa.getByLabel('Limonka',{exact:true})).toHaveCount(0);
    await pa.getByLabel('Złoto',{exact:true}).focus();await pa.keyboard.press('ArrowRight');
    await expect(pa.getByLabel('Błękit',{exact:true})).toBeChecked();
    assert.deepEqual(await rpc(a,'site_get'),before);
    await expect(pa.frameLocator('iframe').locator('[data-template="power"]')).toBeVisible();count++;
    for(const [color,name] of [['gold','Złoto'],['sky','Błękit'],['burgundy','Bordo'],['emerald','Szmaragd'],['ivory','Kość słoniowa']]) {
      await pa.getByLabel(name,{exact:true}).check();await pa.getByRole('button',{name:'Zapisz wygląd',exact:true}).click();
      await expect(pa.getByText(`Zapisany wygląd: ELITE · ${name}`,{exact:true})).toBeVisible();
      await pa.reload();await expect(pa.getByLabel(name,{exact:true})).toBeChecked();
      await expect(pa.frameLocator('iframe').locator('[data-template="elite"]')).toHaveAttribute('data-palette',color);
      await preview.goto(origin+'/app/podglad?source=draft');
      await expect(preview.locator('[data-template="elite"]')).toHaveAttribute('data-palette',color);
      await expect(preview.getByRole('heading',{level:1})).toHaveText(before.draft.payload.business.name);
      const after=await rpc(a,'site_get');assert.deepEqual(after.draft.payload,{...before.draft.payload,appearance:{variant:'elite',color}});
      for(const field of ['id','owner_id','active_publication_id','created_at']) assert.equal(after.site[field],before.site[field]);
      assert.deepEqual(await rpc(a,'site_history',{p_site_id:before.site.id,p_limit:50}),history);
      assert.deepEqual(await rpc(a,'site_current_publication',{p_site_id:before.site.id}),publication);count++;
    }
    for(const width of [360,768,1440]) {
      await pa.setViewportSize({width,height:1000});
      assert.equal(await pa.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      assert.deepEqual((await new AxeBuilder({page:pa}).disableRules(['frame-tested']).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations,[]);count++;
    }
    // Both template defaults are local state only; returning to POWER resets lime.
    await pa.getByLabel('Szablon',{exact:true}).selectOption('power');await expect(pa.getByLabel('Limonka',{exact:true})).toBeChecked();
    await pa.getByLabel('Szablon',{exact:true}).selectOption('elite');await expect(pa.getByLabel('Złoto',{exact:true})).toBeChecked();
    const current=await rpc(a,'site_get');assert.equal(current.draft.payload.appearance.color,'ivory');count++;
    for(const [from,defaultName] of [['power','Limonka'],['balance','Szałwia'],['elite','Złoto']]) {
      await pa.getByLabel('Szablon',{exact:true}).selectOption(from);await expect(pa.getByLabel(defaultName,{exact:true})).toBeChecked();
      for(const [to,name] of [['power','Limonka'],['balance','Szałwia'],['elite','Złoto']]) {if(to===from)continue;await pa.getByLabel('Szablon',{exact:true}).selectOption(to);await expect(pa.getByLabel(name,{exact:true})).toBeChecked();assert.deepEqual(await rpc(a,'site_get'),current);count++;await pa.getByLabel('Szablon',{exact:true}).selectOption(from);}
    }
    await pa.getByLabel('Szablon',{exact:true}).selectOption('elite');
    // A real stale ELITE form cannot overwrite a more recent owner save.
    const second=await ca.newPage();await second.goto(origin+'/app');
    await second.getByLabel('Szmaragd',{exact:true}).check();await second.getByRole('button',{name:'Zapisz wygląd',exact:true}).click();
    await expect(second.getByText('Zapisany wygląd: ELITE · Szmaragd',{exact:true})).toBeVisible();
    const newer=await rpc(a,'site_get');
    await pa.getByRole('button',{name:'Zapisz wygląd',exact:true}).click();
    await expect(pa.locator('main').getByRole('alert')).toContainText('Strona została zmieniona.');assert.deepEqual(await rpc(a,'site_get'),newer);count++;
    // Native form tampering and forbidden Origin use ordinary B cookies.
    await pb.goto(origin+'/app');await pb.getByLabel('Szablon',{exact:true}).selectOption('elite');
    await pb.evaluate(()=>{const n=document.createElement('input');n.type='hidden';n.name='owner_id';n.value='other';document.querySelector('form:has(select)').append(n);});
    await pb.getByRole('button',{name:'Zapisz wygląd',exact:true}).click();
    await expect(pb.locator('main').getByRole('alert')).toContainText('Wybierz dostępny szablon');assert.deepEqual(await rpc(b,'site_get'),other);count++;
    const native=await context(b,{javaScriptEnabled:false}), np=await native.newPage();await np.goto(origin+'/app');
    const hidden=await np.locator('form:has(select) input[type=hidden]').evaluateAll(nodes=>Object.fromEntries(nodes.map(n=>[n.name,n.value])));
    for(const [variant,color] of [['elite','lime'],['power','sage'],['elite','sage'],['elite','__proto__']]) {
      const response=await native.request.post(origin+'/app',{headers:{origin},multipart:{...hidden,variant,color,revision:String(other.draft.revision)}});
      assert.equal(response.status(),200);assert.match(await response.text(),/Wybierz dostępny szablon/);assert.deepEqual(await rpc(b,'site_get'),other);count++;
    }
    const denied=await native.request.post(origin+'/app',{headers:{origin:'https://untrusted.invalid'},multipart:{...hidden,variant:'elite',color:'gold',revision:String(other.draft.revision)}});
    assert.equal(denied.status(),500);assert.deepEqual(await rpc(b,'site_get'),other);assert.deepEqual(await rpc(a,'site_get'),newer);count++;
    // Explicit existing API publication, followed by the real return to POWER.
    await prepareAddress(a);
    const snapshot=await rpc(a,'site_publish',{p_site_id:before.site.id,p_expected_revision:newer.draft.revision});
    await second.reload();await second.getByLabel('Szablon',{exact:true}).selectOption('balance');
    await expect(second.getByLabel('Szałwia',{exact:true})).toBeChecked();await second.getByRole('button',{name:'Zapisz wygląd',exact:true}).click();
    await expect(second.getByText('Zapisany wygląd: BALANCE · Szałwia',{exact:true})).toBeVisible();await second.reload();
    await expect(second.frameLocator('iframe').locator('[data-template="balance"]')).toHaveAttribute('data-palette','sage');
    await preview.goto(origin+'/app/podglad?source=draft');await expect(preview.locator('[data-template="balance"]')).toHaveAttribute('data-palette','sage');
    assert.deepEqual((await rpc(a,'site_get')).draft.payload,{...before.draft.payload,appearance:{variant:'balance',color:'sage'}});count++;
    await second.getByLabel('Szablon',{exact:true}).selectOption('power');
    await expect(second.getByLabel('Limonka',{exact:true})).toBeChecked();
    await second.getByRole('button',{name:'Zapisz wygląd',exact:true}).click();
    await expect(second.getByText('Zapisany wygląd: POWER · Limonka',{exact:true})).toBeVisible();await second.reload();
    await expect(second.frameLocator('iframe').locator('[data-template="power"]')).toHaveAttribute('data-palette','lime');
    await preview.goto(origin+'/app/podglad?source=draft');await expect(preview.locator('[data-template="power"]')).toHaveAttribute('data-palette','lime');
    await preview.goto(origin+'/app/podglad?source=published');await expect(preview.locator('[data-template="elite"]')).toHaveAttribute('data-palette','emerald');
    const projection={...snapshot};delete projection.source_draft_revision;
    assert.deepEqual(await rpc(a,'site_current_publication',{p_site_id:before.site.id}),projection);
    assert.deepEqual((await rpc(a,'site_get')).draft.payload,{...before.draft.payload,appearance:{variant:'power',color:'lime'}});count++;
    console.log(`ELITE actual Next appearance: ${count} checks passed`);return {count};
  } finally {for(const c of contexts)await c.close();await browser.close();}
}
