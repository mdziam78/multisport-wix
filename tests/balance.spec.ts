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
for(const palette of ['sage','teal','lavender','terracotta','navy']) for(const width of [360,768,1440]) for(const example of ['full','minimal']) {
  test(`BALANCE ${palette} ${width}px ${example}: real layout, contrast, keyboard`,async({page})=>{
    await page.setViewportSize({width,height:1000});
    expect((await page.goto(`/balance?palette=${palette}&example=${example}`))?.status()).toBe(200);
    const balance=page.locator('[data-template="balance"]');
    await expect(balance).toHaveAttribute('data-palette',palette);
    await expect(balance.getByRole('heading',{level:1})).toHaveText('Studio Ruchu — przykład');
    for(const name of ['Oferta','Kontakt',...(example==='full'?['Cennik','Galeria']:[])]) await expect(balance.getByRole('heading',{name,exact:true})).toBeVisible();
    await expect(balance.locator('img').first()).toHaveJSProperty('naturalWidth',1200);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations).toEqual([]);
    await balance.getByRole('link',{name:'Przejdź do kontaktu'}).focus();
    await page.keyboard.press('Enter');await expect(page).toHaveURL(/#balance-contact$/);
    const email=balance.locator('a[href^="mailto:"]');await email.focus();await expect(email).toBeFocused();
    expect(await email.evaluate(n=>getComputedStyle(n).outlineStyle)).toBe('solid');
    await balance.getByRole('heading',{level:1}).click();
    await page.evaluate(()=>window.scrollTo(0,0));
    await expect(balance.getByRole('link',{name:'Przejdź do kontaktu'})).not.toBeInViewport();
    await page.screenshot({path:`test-results/balance-${palette}-${width}-${example}.png`,fullPage:true});
  });
}
test('BALANCE minimal document omits optional content; catalog is closed',async({page})=>{
  await page.goto('/balance?example=minimal&palette=sage');
  for(const name of ['O mnie / nas','Cennik','Galeria']) await expect(page.getByRole('heading',{name,exact:true})).toHaveCount(0);
  await expect(page.locator('[data-template="balance"] form')).toHaveCount(0);
  await expect(page.getByRole('navigation',{name:'Palety BALANCE'}).getByRole('link')).toHaveCount(5);
  for(const query of ['palette=unknown','palette=energy','palette=__proto__','palette=sage&palette=teal','palette=sage&owner=other']) expect((await page.goto('/balance?'+query))?.status()).toBe(404);
});

for(const example of ['full','minimal']) test(`Both templates preserve the same ${example} content and media with distinct composition`,async({page})=>{
  await page.setViewportSize({width:1440,height:1000});
  const contents=[];const layouts=[];
  for(const [variant,color] of [['power','lime'],['balance','sage']]) {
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
  expect(contents[0]).toEqual(contents[1]);expect(layouts[0]).not.toEqual(layouts[1]);
});
