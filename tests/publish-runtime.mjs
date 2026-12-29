// Actual built OpenNext worker in isolated workerd. The build points to the
// unavailable example.invalid CI source, never the hosted database or secrets.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL,'https://example.invalid');
const child=spawn(process.execPath,['node_modules/wrangler/bin/wrangler.js','dev','--local','--env','preview','--port','8789','--ip','127.0.0.1','--local-upstream','multisport-wix-preview.mdziam.workers.dev'],{stdio:'ignore',env:{...process.env,WRANGLER_LOG_PATH:process.cwd()+'/.cloudflare/publication-runtime.log'}});
try{
  let ready=false;for(let i=0;i<60;i++){if(child.exitCode!==null)break;try{const r=await fetch('http://127.0.0.1:8789/robots.txt');if(r.ok){ready=true;break;}}catch{}await delay(1000);}assert.ok(ready,'Isolated publication worker did not start');
  for(const path of ['/p/syntetyczna-strona','/p-pro/syntetyczna-strona']){
    const response=await fetch('http://127.0.0.1:8789'+path,{headers:{host:'multisport-wix-preview.mdziam.workers.dev'}});assert.equal(response.status,503,'Real source outage must be HTTP 503 before streaming');assert.ok(response.headers.get('cache-control').includes('no-store'));assert.ok(response.headers.get('x-robots-tag').includes('noindex'));console.log('PASS isolated workerd actual '+path.split('/')[1]+' source outage returns 503/no-store/noindex');
  }
}finally{child.kill();}
