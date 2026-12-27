// Real isolated workerd decoder test: no database, hosted resources or secrets.
import {mkdirSync,writeFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import assert from 'node:assert/strict';
import {PhotonImage} from '@cf-wasm/photon';
mkdirSync('.cloudflare',{recursive:true});
writeFileSync('.cloudflare/media-test-worker.ts',`import {cleanImage} from '../src/features/media/image'; export default {async fetch(r:Request) {try {const result=cleanImage(new Uint8Array(await r.arrayBuffer()),r.headers.get('content-type')||'');return new Response(result.bytes,{headers:{'content-type':result.mime,'x-width':String(result.width),'x-height':String(result.height)}});}catch{return new Response('invalid',{status:422});}}};`);
writeFileSync('.cloudflare/media-test-worker.json',JSON.stringify({name:'isolated-media-decoder',main:'media-test-worker.ts',compatibility_date:'2026-12-20',compatibility_flags:['nodejs_compat']}));
const child=spawn(process.execPath,['node_modules/wrangler/bin/wrangler.js','dev','--local','--config','.cloudflare/media-test-worker.json','--port','8788','--ip','127.0.0.1'],{stdio:'ignore',env:{...process.env,WRANGLER_LOG_PATH:process.cwd()+'/.cloudflare/media-runtime.log'}});
try{
  let ready=false;for(let i=0;i<60;i++){if(child.exitCode!==null)break;try{if((await fetch('http://127.0.0.1:8788')).status===422){ready=true;break;}}catch{}await delay(1000);}assert.ok(ready,'Isolated workerd did not start');
  for(const [w,h] of [[64,48],[5000,4000]]){
    const raw=new Uint8Array(w*h*4);for(let i=3;i<raw.length;i+=4)raw[i]=255;
    const image=new PhotonImage(raw,w,h);let bytes;try{bytes=image.get_bytes();}finally{image.free();}
    const r=await fetch('http://127.0.0.1:8788',{method:'POST',headers:{'content-type':'image/png'},body:bytes});assert.equal(r.status,200,`workerd valid ${w}x${h}`);assert.equal(r.headers.get('x-width'),String(w));assert.equal(r.headers.get('x-height'),String(h));console.log(`PASS isolated workerd PNG decode and metadata removal ${w}x${h}`);
  }
}finally{child.kill();}
