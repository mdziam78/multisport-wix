import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
test.beforeEach(async({context})=>{
  if(process.env.PLAYWRIGHT_PREVIEW!=='1') return;
  const id=process.env.PREVIEW_ACCESS_CLIENT_ID, secret=process.env.PREVIEW_ACCESS_CLIENT_SECRET;
  if(!id||!secret) throw new Error('Missing configured PREVIEW Access credentials');
  // Credentials only go to the exact protected host. No trace/session files.
  await context.route('**/*',route=>{
    const headers={...route.request().headers()};
    if(new URL(route.request().url()).origin==='https://multisport-wix-preview.mdziam.workers.dev') {
      headers['CF-Access-Client-Id']=id;headers['CF-Access-Client-Secret']=secret;
    }
    return route.continue({headers});
  });
});
for (const width of [360,768,1440]) for (const example of ['minimal','full']) {
  test(`Page engine ${example} ${width}px`, async ({page})=>{
    await page.setViewportSize({width,height:1000});
    const response=await page.goto(`/page-engine?example=${example}`);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading',{level:1})).toHaveText('Studio Ruchu — przykład');
    await expect(page.getByRole('heading',{name:'Oferta',exact:true})).toBeVisible();
    await expect(page.getByRole('heading',{name:'Kontakt',exact:true})).toHaveCount(1);
    await expect(page.getByRole('heading',{name:'Galeria',exact:true})).toHaveCount(example==='full'?1:0);
    await expect(page.getByRole('heading',{name:'Cennik',exact:true})).toHaveCount(example==='full'?1:0);
    await expect(page.locator('article img').first()).toHaveJSProperty('naturalWidth',1200);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
    expect(axe.violations).toEqual([]);
    await page.locator('article a').first().focus();
    await expect(page.locator('article a').first()).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#page-contact$/);
    await page.screenshot({path:`test-results/page-engine-${example}-${width}.png`,fullPage:true});
  });
}
test('Page engine diagnostics, legacy and escaped text',async({page})=>{
  for(const example of ['invalid','legacy']) {
    await page.goto(`/page-engine?example=${example}`);
    await expect(page.getByRole('heading',{level:1})).toHaveText('Dokument nie jest gotowy do podglądu');
    await expect(page.locator('article')).toHaveCount(0);
  }
  let dialog=false;page.on('dialog',async d=>{dialog=true;await d.dismiss();});
  await page.goto('/page-engine?example=xss');
  await expect(page.getByRole('heading',{level:1})).toHaveText('<script>alert(1)</script>');
  expect(dialog).toBe(false);
  await expect(page.locator('article script')).toHaveCount(0);
  expect((await page.goto('/page-engine?example=unknown'))?.status()).toBe(404);
});
test('Private preview denies anonymous access without creating data',async({page})=>{
  await page.goto('/app/podglad?source=draft');
  await expect(page).toHaveURL(/\/logowanie$/);
  await expect(page.locator('article')).toHaveCount(0);
});
