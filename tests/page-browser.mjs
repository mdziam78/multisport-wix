import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';
import { createServerClient } from '@supabase/ssr';
import { minimalExample } from '../src/page-engine/examples.ts';
import {cycleRpc,ownedFixture,prepareAddress} from './publish-support.mjs';

/** Ordinary Auth sessions -> official SSR cookie adapter -> real Next server.
 * No forged tokens, storageState, traces, passwords or response dumps. */
export async function runPrivatePageBrowser(a,b,{origin,url,key,accessHeaders={},phase='lifecycle'}) {
  assert.ok(['http://localhost:3000','https://multisport-wix-preview.mdziam.workers.dev'].includes(origin));
  const browser=await chromium.launch();
  const contexts=[];
  async function context(sdk) {
    const jar=new Map();
    const ssr=createServerClient(url,key,{cookies:{getAll:()=>[...jar].map(([name,value])=>({name,value})),setAll:values=>values.forEach(c=>jar.set(c.name,c.value))}});
    const {data:{session}}=await sdk.auth.getSession();assert.ok(session);
    const login=await ssr.auth.setSession({access_token:session.access_token,refresh_token:session.refresh_token});assert.equal(login.error,null);
    const c=await browser.newContext(); contexts.push(c);
    await c.addCookies([...jar].map(([name,value])=>({name,value,url:origin,httpOnly:true,secure:origin.startsWith('https:'),sameSite:'Lax'})));
    await c.route('**/*',route=>route.continue({headers:{...route.request().headers(),...(new URL(route.request().url()).origin===origin?accessHeaders:{})}}));
    return c;
  }
  async function rpc(name,args) {const r=await cycleRpc(a,name,args);assert.equal(r.error?.code??null,null,`Private UI fixture ${name} failed`);return r.data;}
  try {
    const ca=await context(a), cb=await context(b), pa=await ca.newPage(), pb=await cb.newPage();
    const initial=await rpc('site_get');
    if(phase==='empty') {
      assert.equal(initial,null);
      for(const page of [pa,pb]) {
        await page.goto(origin+'/app/podglad?source=draft');
        await expect(page.getByRole('heading',{level:1})).toHaveText('Nie masz jeszcze strony');
      }
      assert.equal(await rpc('site_get'),null);
      console.log('PASS private Next browser: two real new identities, absent site, GET has no side effects');
      return {count:2};
    }
    if(phase==='legacy') {
      assert.equal(initial?.draft.payload._test,'MS-03-02');
      await pa.goto(origin+'/app/podglad?source=draft');
      await expect(pa.getByRole('heading',{level:1})).toHaveText('Dokument nie jest gotowy do podglądu');
      assert.deepEqual(await rpc('site_get'),initial);
      console.log('PASS private Next browser: legacy diagnostic without rewriting stored content');
      return {count:1};
    }
    assert.ok(initial?.draft.payload.business?.name?.startsWith('MS-03-03 test '),'Only marked synthetic documents can be edited');
    const site=initial.site.id;
    let revision=initial.draft.revision;
    const save=async payload=>{const d=await rpc('site_save_draft',{p_site_id:site,p_expected_revision:revision,p_format_version:1,p_payload:payload});revision=d.revision;};
    await save({});
    const response=await pa.goto(origin+'/app/podglad?source=draft');
    assert.ok(response.headers()['cache-control'].includes('no-store'));
    await expect(pa.getByRole('heading',{level:1})).toHaveText('Dokument nie jest gotowy do podglądu');
    await pa.goto(origin+'/app/podglad?source=published');
    await expect(pa.getByRole('heading',{level:1})).toHaveText('Brak publikacji');
    const payload=await ownedFixture(ca,origin,minimalExample);payload.business.name='MS-03-03 test browser published';
    await save(payload);
    await prepareAddress(a);
    const publication=await rpc('site_publish',{p_site_id:site,p_expected_revision:revision});
    await pa.goto(origin+'/app/podglad?source=published');
    await expect(pa.getByRole('heading',{level:1})).toHaveText(payload.business.name);
    await pa.reload();await expect(pa.getByRole('heading',{level:1})).toHaveText(payload.business.name);
    const draft={...payload,business:{...payload.business,name:'MS-03-03 test browser draft'}};
    await save(draft);
    await pa.goto(origin+'/app/podglad?source=draft');
    await expect(pa.getByRole('heading',{level:1})).toHaveText(draft.business.name);
    await pa.goto(origin+'/app/podglad?source=published');
    await expect(pa.getByRole('heading',{level:1})).toHaveText(payload.business.name);
    await pb.goto(origin+'/app/podglad?source=draft');
    await expect(pb.getByRole('heading',{name:payload.business.name})).toHaveCount(0);
    assert.equal((await pa.goto(origin+'/app/podglad?source=draft&owner=other')).status(),404);
    await rpc('site_withdraw',{p_site_id:site,p_expected_publication_id:publication.id});
    await pa.goto(origin+'/app/podglad?source=published');
    await expect(pa.getByRole('heading',{level:1})).toHaveText('Brak publikacji');
    assert.equal((await rpc('site_get')).draft.revision,revision,'GET must never mutate data');
    console.log('PASS private Next browser: real A/B sessions, incomplete draft, snapshot, reload, changed draft, isolation, no fallback, withdrawal, no-store');
    return {count:10};
  } finally {for(const c of contexts)await c.close();await browser.close();}
}
