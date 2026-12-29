import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';
import { createServerClient } from '@supabase/ssr';
import AxeBuilder from '@axe-core/playwright';
import { minimalExample } from '../src/page-engine/examples.ts';
import { cycleRpc,ownedFixture,prepareAddress } from './publish-support.mjs';

export async function runDashboardBrowser(a, b, { origin, url, key }) {
  const browser = await chromium.launch();
  const contexts = [];
  let count = 0;
  async function accessibility(page, label) {
    for (const width of [360,768,1440]) {
      await page.setViewportSize({width,height:1000}); await page.reload();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),false,`${label} overflow at ${width}`);
      // Sandboxed thumbnail is tested separately as a top-level authenticated
      // route; axe cannot inspect its intentionally opaque frame origin.
      const axe = await new AxeBuilder({page}).exclude('iframe').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
      assert.equal(axe.violations.length,0,`${label} axe at ${width}`); count++;
    }
  }
  async function rpc(sdk, name, args = {}) {
    const result = await cycleRpc(sdk,name, args);
    assert.ok(!result.error, `Dashboard test RPC ${name} failed`);
    return result.data;
  }
  async function context(sdk) {
    const c = await browser.newContext(); contexts.push(c);
    if (sdk) {
      const jar = new Map();
      const ssr = createServerClient(url, key, { cookies: { getAll: () => [...jar].map(([name,value]) => ({name,value})), setAll: values => values.forEach(c => jar.set(c.name,c.value)) } });
      const { data: { session } } = await sdk.auth.getSession();
      assert.ok(session);
      const established = await ssr.auth.setSession({access_token:session.access_token,refresh_token:session.refresh_token});
      assert.equal(established.error, null);
      await c.addCookies([...jar].map(([name,value]) => ({name,value,url:origin,httpOnly:true,secure:origin.startsWith('https:'),sameSite:'Lax'})));
    }
    return c;
  }
  try {
    const ca = await context(a), cb = await context(b), anonymous = await context();
    const pa = await ca.newPage(), pb = await cb.newPage(), pn = await anonymous.newPage();
    for (const path of ['/app','/app/kontakty','/app/miniatura']) {
      await pn.goto(origin + path); await expect(pn).toHaveURL(origin + '/logowanie'); count++;
    }
    const response = await pa.goto(origin + '/app');
    assert.ok(response.headers()['cache-control'].includes('no-store'));
    await expect(pa.getByRole('heading', { name:'Nie masz jeszcze strony' })).toBeVisible();
    await expect(pa.getByRole('link', { name:'Dodaj stronę', exact:true })).toHaveAttribute('href','/app/edytuj');
    assert.equal(await rpc(a,'site_get'),null); count++;
    await accessibility(pa,'Empty dashboard');
    const navigation = pa.getByRole('navigation', { name:'Pulpit klienta' });
    assert.deepEqual(await navigation.getByRole('link').allTextContents(), ['Moja strona','Kontakty z witryny']);
    await expect(navigation.getByRole('link', {name:'Moja strona',exact:true})).toHaveAttribute('aria-current','page'); count++;
    await navigation.getByRole('link',{name:'Kontakty z witryny'}).click();
    await expect(pa.getByRole('heading',{name:'Kontakty nie są jeszcze podłączone'})).toBeVisible();
    await expect(pa.getByText('Nie masz jeszcze kontaktów z witryny',{exact:true})).toHaveCount(0);
    assert.equal(await rpc(a,'site_get'),null); count++;
    await accessibility(pa,'Unavailable contacts');
    const siteB = await rpc(b,'site_create');
    let bOwned = await rpc(b,'site_get');
    const docB = structuredClone(minimalExample); docB.business.name = 'MS-06-01 konto B';
    await rpc(b,'site_save_draft',{p_site_id:siteB.id,p_expected_revision:bOwned.draft.revision,p_format_version:1,p_payload:docB});
    const siteA = await rpc(a,'site_create');
    let current = await rpc(a,'site_get');
    await pa.goto(origin + '/app');
    await expect(pa.getByText('Nazwa nieuzupełniona',{exact:true})).toBeVisible();
    await expect(pa.locator('iframe')).toHaveCount(0); count++;
    const docA = await ownedFixture(ca,origin,minimalExample); docA.business.name = 'MS-06-01 konto A';
    await rpc(a,'site_save_draft',{p_site_id:siteA.id,p_expected_revision:current.draft.revision,p_format_version:1,p_payload:docA});
    current = await rpc(a,'site_get');
    await pa.goto(origin + '/app');
    await expect(pa.getByText(docA.business.name,{exact:true})).toBeVisible();
    await expect(pa.getByText('Wersja robocza',{exact:true})).toBeVisible();
    await expect(pa.getByText('Nie opublikowano',{exact:true})).toBeVisible();
    await expect(pa.locator('time')).toHaveAttribute('datetime',siteA.created_at);
    await expect(pa.frameLocator('iframe').getByRole('heading',{level:1})).toHaveText(docA.business.name); count++;
    await accessibility(pa,'Draft dashboard');
    await pa.goto(origin + '/app/miniatura');
    await accessibility(pa,'Own thumbnail');
    await pa.keyboard.press('Control+Home');
    await pa.goto(origin + '/app'); await pa.keyboard.press('Tab'); await pa.keyboard.press('Enter');
    await expect(pa.locator('#pulpit')).toBeFocused(); count++;
    await prepareAddress(a);
    const publication = await rpc(a,'site_publish',{p_site_id:siteA.id,p_expected_revision:current.draft.revision});
    await pa.reload(); await expect(pa.getByText('Opublikowana',{exact:true})).toBeVisible();
    assert.ok((await pa.locator('time').evaluateAll(nodes => nodes.map(n => n.getAttribute('datetime')))).includes(publication.published_at));
    // Publication now has a reserved real projection; QR still never points to a draft.
    await expect(pa.getByRole('region',{name:'Adres i kod QR'})).toBeVisible();
    await expect(pa.getByRole('link',{name:'Otwórz stronę',exact:true})).toHaveAttribute('href',/\/p\//);count++;
    const changed = structuredClone(docA); changed.business.name = 'MS-06-01 zmieniony draft A';
    await rpc(a,'site_save_draft',{p_site_id:siteA.id,p_expected_revision:current.draft.revision,p_format_version:1,p_payload:changed});
    await pa.reload(); await expect(pa.getByText('Opublikowana z nieopublikowanymi zmianami',{exact:true})).toBeVisible();
    assert.equal((await rpc(a,'site_current_publication',{p_site_id:siteA.id})).payload.business.name,docA.business.name); count++;
    const before = await rpc(a,'site_get');
    await pa.goto(origin + `/app?site=${siteB.id}&owner=${siteB.owner_id}`);
    await expect(pa.getByText(docB.business.name,{exact:true})).toHaveCount(0);
    await expect(pa.frameLocator('iframe').getByRole('heading',{level:1})).toHaveText(changed.business.name);
    await pb.goto(origin + `/app?site=${siteA.id}`);
    await expect(pb.getByText(docB.business.name,{exact:true})).toBeVisible();
    await expect(pb.getByText(changed.business.name,{exact:true})).toHaveCount(0);
    await pb.goto(origin + `/app/miniatura?site=${siteA.id}`);
    await expect(pb.getByRole('heading',{level:1})).toHaveText(docB.business.name);
    assert.deepEqual(await rpc(a,'site_get'),before); count++;
    await pa.goto(origin + '/app/kontakty');
    await expect(pa.getByText('Statystyki odwiedzin',{exact:true})).toHaveCount(0);
    await pa.goto(origin + '/app');
    await expect(pa.getByRole('link',{name:'Edytuj stronę',exact:true})).toHaveAttribute('href','/app/edytuj');
    await expect(pa.getByText('Statystyki nie są jeszcze podłączone. Pakiet klienta i pomiar odwiedzin nie są dostępne.',{exact:true})).toBeVisible();
    assert.deepEqual(await rpc(a,'site_get'),before); count++;
    // Real cookie loss, not a forged token. These are isolated accounts.
    await ca.clearCookies(); await pa.reload(); await expect(pa).toHaveURL(origin + '/logowanie'); count++;
    console.log(`Dashboard real Next/Auth/PostgreSQL: ${count} checks passed`);
    return {count};
  } finally { for (const c of contexts) await c.close(); await browser.close(); }
}
