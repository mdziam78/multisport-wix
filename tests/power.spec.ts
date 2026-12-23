import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.beforeEach(async({context})=>{
  if(process.env.PLAYWRIGHT_PREVIEW!=='1') return;
  const id=process.env.PREVIEW_ACCESS_CLIENT_ID, secret=process.env.PREVIEW_ACCESS_CLIENT_SECRET;
  if(!id||!secret) throw new Error('Missing configured PREVIEW Access credentials');
  await context.route('**/*',route=>{
    const headers={...route.request().headers()};
    if(new URL(route.request().url()).origin==='https://multisport-wix-preview.mdziam.workers.dev') {
      headers['CF-Access-Client-Id']=id;headers['CF-Access-Client-Secret']=secret;
    }
    return route.continue({headers});
  });
});
for(const palette of ['lime','blue','violet','coral','graphite']) for(const width of [360,768,1440]) {
  test(`POWER ${palette} ${width}px: real layout, contrast, keyboard`,async({page})=>{
    await page.setViewportSize({width,height:1000});
    expect((await page.goto(`/power?palette=${palette}`))?.status()).toBe(200);
    const power=page.locator('[data-template="power"]');
    await expect(power).toHaveAttribute('data-palette',palette);
    await expect(power.getByRole('heading',{level:1})).toHaveText('Studio Ruchu — przykład');
    for(const name of ['Oferta','Cennik','Galeria','Kontakt']) await expect(power.getByRole('heading',{name,exact:true})).toBeVisible();
    await expect(power.locator('img').first()).toHaveJSProperty('naturalWidth',1200);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations).toEqual([]);
    await power.getByRole('link',{name:'Przejdź do kontaktu'}).focus();
    await page.keyboard.press('Enter');await expect(page).toHaveURL(/#power-contact$/);
    const email=power.locator('a[href^="mailto:"]');await email.focus();await expect(email).toBeFocused();
    await power.getByRole('heading',{level:1}).click();
    await page.evaluate(()=>window.scrollTo(0,0));
    await expect(power.getByRole('link',{name:'Przejdź do kontaktu'})).not.toBeInViewport();
    await page.screenshot({path:`test-results/power-${palette}-${width}.png`,fullPage:true});
  });
}
test('POWER minimal document omits optional content; catalog is closed',async({page})=>{
  await page.goto('/power?example=minimal&palette=lime');
  for(const name of ['O mnie / nas','Cennik','Galeria']) await expect(page.getByRole('heading',{name,exact:true})).toHaveCount(0);
  await expect(page.locator('[data-template="power"] form')).toHaveCount(0);
  await expect(page.getByRole('navigation',{name:'Palety POWER'}).getByRole('link')).toHaveCount(5);
  for(const query of ['palette=unknown','palette=energy','palette=__proto__','palette=lime&palette=blue','palette=lime&owner=other']) expect((await page.goto('/power?'+query))?.status()).toBe(404);
});
