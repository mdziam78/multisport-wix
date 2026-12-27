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
for(const palette of ['gold','sky','burgundy','emerald','ivory']) for(const width of [360,768,1440]) for(const example of ['full','minimal']) {
  test(`ELITE ${palette} ${width}px ${example}: real layout, contrast, keyboard`,async({page})=>{
    await page.setViewportSize({width,height:1000});
    expect((await page.goto(`/elite?palette=${palette}&example=${example}`))?.status()).toBe(200);
    const elite=page.locator('[data-template="elite"]');
    await expect(elite).toHaveAttribute('data-palette',palette);
    await expect(elite.getByRole('heading',{level:1})).toHaveText('Studio Ruchu — przykład');
    for(const name of ['Oferta','Kontakt',...(example==='full'?['Cennik','Galeria']:[])]) await expect(elite.getByRole('heading',{name,exact:true})).toBeVisible();
    await expect(elite.locator('img').first()).toHaveJSProperty('naturalWidth',1200);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations).toEqual([]);
    await elite.getByRole('link',{name:'Przejdź do kontaktu'}).focus();
    await page.keyboard.press('Enter');await expect(page).toHaveURL(/#elite-contact$/);
    const email=elite.locator('a[href^="mailto:"]');await email.focus();await expect(email).toBeFocused();
    expect(await email.evaluate(n=>getComputedStyle(n).outlineStyle)).toBe('solid');
    await elite.getByRole('heading',{level:1}).click();
    await page.evaluate(()=>window.scrollTo(0,0));
    await expect(elite.getByRole('link',{name:'Przejdź do kontaktu'})).not.toBeInViewport();
    await page.screenshot({path:`test-results/elite-${palette}-${width}-${example}.png`,fullPage:true});
  });
}
test('ELITE minimal document omits optional content; catalog is closed',async({page})=>{
  await page.goto('/elite?example=minimal&palette=gold');
  for(const name of ['O mnie / nas','Cennik','Galeria']) await expect(page.getByRole('heading',{name,exact:true})).toHaveCount(0);
  await expect(page.locator('[data-template="elite"] form')).toHaveCount(0);
  await expect(page.getByRole('navigation',{name:'Palety ELITE'}).getByRole('link')).toHaveCount(5);
  for(const query of ['palette=unknown','palette=energy','palette=__proto__','palette=gold&palette=sky','palette=gold&owner=other']) expect((await page.goto('/elite?'+query))?.status()).toBe(404);
});

for(const example of ['full','minimal']) test(`Three templates preserve the same ${example} content and media with distinct composition`,async({page})=>{
  await page.setViewportSize({width:1440,height:1000});
  const contents=[];const layouts=[];
  for(const [variant,color] of [['power','lime'],['balance','sage'],['elite','gold']]) {
    await page.goto(`/${variant}?palette=${color}&example=${example}`);
    const root=page.locator(`[data-template="${variant}"]`);
    contents.push(await root.evaluate(n=>({
      headings:[...n.querySelectorAll('h1,h2,h3')].map(e=>e.textContent),
      paragraphs:[...n.querySelectorAll('p')].filter(e=>!e.className.includes('eyebrow')).map(e=>e.textContent),
      images:[...n.querySelectorAll('img')].map(e=>({src:e.getAttribute('src'),alt:e.alt})),
      contacts:[...n.querySelectorAll('a[href^="mailto:"],a[href^="tel:"],a[target="_blank"]')].map(e=>e.getAttribute('href')),
    })));
    layouts.push(await root.evaluate(n=>{
      const title=n.querySelector('h1'), offer=n.querySelector('section[id$="offer"] ul');
      if(!title||!offer) throw new Error('Missing real template composition');
      return {font:getComputedStyle(title).fontFamily,background:getComputedStyle(n).backgroundColor,offerColumns:getComputedStyle(offer).display};
    }));
  }
  expect(contents[0]).toEqual(contents[1]);expect(contents[1]).toEqual(contents[2]);expect(new Set(layouts.map(x=>JSON.stringify(x))).size).toBe(3);
});
