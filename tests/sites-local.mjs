import { createClient } from "@supabase/supabase-js";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";
import { runSiteSuite } from "./sites-api.mjs";
import { runPageCorpus } from './page-api.mjs';
import { runPrivatePageBrowser } from './page-browser.mjs';
import {chromium} from '@playwright/test';
import {authenticatedContext,uploadSynthetic,isolatedSql} from './publish-support.mjs';

// Only an isolated CLI stack. Never load .env.local or use hosted credentials.
const origin="http://127.0.0.1:54321";
const mail="http://127.0.0.1:54324";
const key=process.env.SITES_LOCAL_PUBLISHABLE_KEY;
if(!key) throw new Error("Missing isolated stack publishable key");
function client(){
  const storage=new Map();
  return createClient(origin,key,{auth:{flowType:"pkce",persistSession:true,autoRefreshToken:false,detectSessionInUrl:false,
    storage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>{storage.set(k,v);},removeItem:k=>{storage.delete(k);}}}});
}
async function confirmedIdentity(label){
  const sdk=client(); const email=`sites-${label}-${crypto.randomUUID()}@example.test`;
  const password=`Site-test-${crypto.randomUUID()}!`;
  const signup=await sdk.auth.signUp({email,password,options:{emailRedirectTo:"http://localhost:3000/auth/confirm"}});
  assert.equal(signup.error?.code??null,null,"Isolated signup failed");
  assert.equal(signup.data.session,null,"Email confirmation must remain enabled");
  let html;
  for(let i=0;i<45;i++){
    const listing=await (await fetch(`${mail}/api/v1/messages`)).json();
    const message=listing.messages?.find(m=>m.To?.some(t=>t.Address===email));
    if(message){html=(await (await fetch(`${mail}/api/v1/message/${message.ID}`)).json()).HTML;break;}
    await delay(1000);
  }
  assert.ok(html,"Real local confirmation email was not delivered");
  const links=[...html.matchAll(/href="([^"]+)"/g)].map(m=>m[1].replaceAll("&amp;","&"));
  const link=links.map(x=>new URL(x)).find(x=>x.origin===origin&&x.pathname==="/auth/v1/verify"&&x.searchParams.get("type")==="signup");
  assert.ok(link,"Missing actual signup verification link");
  const response=await fetch(link,{redirect:"manual"});
  const destination=new URL(response.headers.get("location"));
  assert.equal(destination.origin,"http://localhost:3000");
  const code=destination.searchParams.get("code"); assert.ok(code,"Actual verification did not issue PKCE code");
  const exchanged=await sdk.auth.exchangeCodeForSession(code);
  assert.equal(exchanged.error?.code??null,null,"Actual PKCE exchange failed");
  assert.ok((await sdk.auth.getUser()).data.user?.email_confirmed_at);
  return sdk;
}
try{
  const a=await confirmedIdentity("a"), b=await confirmedIdentity("b");
  const anon=createClient(origin,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  const browserOptions={origin:process.env.PAGE_BROWSER_ORIGIN,url:origin,key};
  await runPrivatePageBrowser(a,b,{...browserOptions,phase:'empty'});
  const browser=await chromium.launch();let heroAsset;
  try{const c=await authenticatedContext(browser,a,{url:origin,key,origin:process.env.PAGE_BROWSER_ORIGIN});try{heroAsset='media:'+await uploadSynthetic(c,process.env.PAGE_BROWSER_ORIGIN);}finally{await c.close();}}finally{await browser.close();}
  const result=await runSiteSuite(a,b,anon,{heroAsset});
  await runPageCorpus(a,anon,{validatePublished:payload=>isolatedSql(`select site_data.page_valid('${JSON.stringify(payload).replaceAll("'","''")}'::jsonb,'published');`)==='t'});
  await runPrivatePageBrowser(a,b,browserOptions);
  console.log(`Sites isolated API: ${result.count} groups passed (real Auth, email and PostgreSQL)`);
  await a.auth.signOut({scope:"local"}); await b.auth.signOut({scope:"local"});
}catch(error){
  // Never dump response bodies, session objects or email links in CI output.
  console.error(error instanceof Error ? error.message : "Sites isolated API failed"); process.exitCode=1;
}
