import assert from 'node:assert/strict';
import {chromium,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {createServerClient} from '@supabase/ssr';

// Dedicated controlled test browser, never the owner's personal Chrome profile.
// The owner completes normal Cloudflare Access sign-in. No Access bypass/token export.
// This hosted suite never publishes, withdraws, restores or deletes a snapshot.
export async function runEliteHostedBrowser(a,b,{url,key}) {
  const origin='https://multisport-wix-preview.mdziam.workers.dev';
  const rpc=async(sdk,name,args={})=>{const r=await sdk.rpc(name,args);assert.ok(!r.error,`Hosted UI RPC ${name} failed`);return r.data;};
  const before=await rpc(a,'site_get'), other=await rpc(b,'site_get');
  assert.ok(/^MS-(03-03|06-01|04-01|04-02|04-03) /.test(before?.draft.payload.business?.name??''),'Controlled synthetic page required');
  assert.ok(other&&before.site.owner_id!==other.site.owner_id);
  const history=await rpc(a,'site_history',{p_site_id:before.site.id,p_limit:50});
  const publication=await rpc(a,'site_current_publication',{p_site_id:before.site.id});
  const browser=await chromium.launch({headless:false});
  let count=0, step='setup';
  try {
    const jar=new Map(),ssr=createServerClient(url,key,{cookies:{getAll:()=>[...jar].map(([name,value])=>({name,value})),setAll:values=>values.forEach(c=>jar.set(c.name,c.value))}});
    const {data:{session}}=await a.auth.getSession();assert.ok(session);
    assert.equal((await ssr.auth.setSession({access_token:session.access_token,refresh_token:session.refresh_token})).error,null);
    const context=await browser.newContext({viewport:{width:1440,height:1000}});
    await context.addCookies([...jar].map(([name,value])=>({name,value,url:origin,httpOnly:true,secure:true,sameSite:'Lax'})));
    const page=await context.newPage();
    console.log('Complete normal Cloudflare Access sign-in in the new ELITE test browser. Do not enter credentials in chat.');
    step='normal-access-sign-in';
    await page.goto(origin+'/app');
    await page.waitForURL(u=>u.origin===origin&&u.pathname==='/app',{timeout:300000});
    await expect(page.getByLabel('Szablon',{exact:true})).toBeVisible({timeout:30000});
    const preview=await context.newPage();
    async function unchanged() {
      const current=await rpc(a,'site_get');
      const {appearance: ignoredBefore,...original}=before.draft.payload;
      const {appearance: ignoredAfter,...content}=current.draft.payload;
      void ignoredBefore;void ignoredAfter;
      assert.deepEqual(content,original);
      for(const field of ['id','owner_id','created_at','active_publication_id']) assert.equal(current.site[field],before.site[field]);
      assert.deepEqual(await rpc(a,'site_history',{p_site_id:before.site.id,p_limit:50}),history);
      assert.deepEqual(await rpc(a,'site_current_publication',{p_site_id:before.site.id}),publication);
      assert.deepEqual(await rpc(b,'site_get'),other);
    }
    async function save(variant,color,name) {
      step=`appearance-${variant}-${color}`;
      const current=await rpc(a,'site_get');
      await page.getByLabel('Szablon',{exact:true}).selectOption(variant);
      await page.getByLabel(name,{exact:true}).check();
      if(current.draft.payload.appearance?.variant!==variant||current.draft.payload.appearance?.color!==color) {
        await expect(page.getByText('Niezapisane ustawienia. Zapisz wygląd, aby zaktualizować podgląd.',{exact:true})).toBeVisible();
        await page.getByRole('button',{name:'Zapisz wygląd',exact:true}).click();
        await expect(page.getByText(`Zapisany wygląd: ${variant.toUpperCase()} · ${name}`,{exact:true})).toBeVisible();
      }
      await page.reload();
      await expect(page.getByLabel(name,{exact:true})).toBeChecked();
      await expect(page.frameLocator('iframe').locator(`[data-template="${variant}"]`)).toHaveAttribute('data-palette',color);
      await preview.goto(origin+'/app/podglad?source=draft');
      await expect(preview.locator(`[data-template="${variant}"]`)).toHaveAttribute('data-palette',color);
      await expect(preview.getByRole('heading',{level:1})).toHaveText(before.draft.payload.business.name);
      assert.deepEqual((await rpc(a,'site_get')).draft.payload.appearance,{variant,color});
      await unchanged();count++;
    }
    await save('power','lime','Limonka');
    const base=await rpc(a,'site_get');
    step='unsaved-defaults';
    for(const [from,defaultName] of [['power','Limonka'],['balance','Szałwia'],['elite','Złoto']]) {
      await page.getByLabel('Szablon',{exact:true}).selectOption(from);await expect(page.getByLabel(defaultName,{exact:true})).toBeChecked();
      for(const [to,name] of [['power','Limonka'],['balance','Szałwia'],['elite','Złoto']]) {
        if(from===to)continue;
        await page.getByLabel('Szablon',{exact:true}).selectOption(to);await expect(page.getByLabel(name,{exact:true})).toBeChecked();
        assert.deepEqual(await rpc(a,'site_get'),base);count++;
        await page.getByLabel('Szablon',{exact:true}).selectOption(from);
      }
    }
    for(const [color,name] of [['gold','Złoto'],['sky','Błękit'],['burgundy','Bordo'],['emerald','Szmaragd'],['ivory','Kość słoniowa']]) await save('elite',color,name);
    for(const width of [360,768,1440]) {
      step=`responsive-${width}`;
      await page.setViewportSize({width,height:1000});await preview.setViewportSize({width,height:1000});
      for(const target of [page,preview]) {
        assert.equal(await target.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
        const axe=new AxeBuilder({page:target}).withTags(['wcag2a','wcag2aa','wcag21aa']);
        if(target===page)axe.disableRules(['frame-tested']); // Full private preview tested separately above.
        assert.deepEqual((await axe.analyze()).violations,[]);
      }
      count++;
    }
    await save('balance','sage','Szałwia');await save('power','lime','Limonka');
    await unchanged();
    return {status:'passed',count,environment:'hosted protected Worker, actual private UI, ordinary confirmed owner session; normal Access sign-in; no publication operations'};
  } catch {
    const error=new Error('Hosted private UI check failed; no private data logged');
    error.safeStage=step;throw error;
  } finally {
    try {
      const current=await rpc(a,'site_get'), payload={...current.draft.payload};
      if(Object.hasOwn(before.draft.payload,'appearance'))payload.appearance=before.draft.payload.appearance;else delete payload.appearance;
      await rpc(a,'site_save_draft',{p_site_id:before.site.id,p_expected_revision:current.draft.revision,p_format_version:1,p_payload:payload});
      assert.deepEqual((await rpc(a,'site_get')).draft.payload,before.draft.payload);
    } finally {await browser.close();}
  }
}
