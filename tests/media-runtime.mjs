// Real isolated workerd decoder test: no database, hosted resources or secrets.
import {mkdirSync,writeFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import assert from 'node:assert/strict';
import {PhotonImage} from '@cf-wasm/photon';
import {syntheticImages} from './builder-browser.mjs';
import {crc32} from 'node:zlib';
mkdirSync('.cloudflare',{recursive:true});
writeFileSync('.cloudflare/media-test-worker.ts',`import {cleanImage} from '../src/features/media/image'; export default {async fetch(r:Request) {try {const result=cleanImage(new Uint8Array(await r.arrayBuffer()),r.headers.get('content-type')||'');return new Response(result.bytes,{headers:{'content-type':result.mime,'x-width':String(result.width),'x-height':String(result.height)}});}catch{return new Response('invalid',{status:422});}}};`);
writeFileSync('.cloudflare/media-test-worker.json',JSON.stringify({name:'isolated-media-decoder',main:'media-test-worker.ts',compatibility_date:'2026-12-20',compatibility_flags:['nodejs_compat']}));
const child=spawn(process.execPath,['node_modules/wrangler/bin/wrangler.js','dev','--local','--config','.cloudflare/media-test-worker.json','--port','8788','--ip','127.0.0.1'],{stdio:'ignore',env:{...process.env,WRANGLER_LOG_PATH:process.cwd()+'/.cloudflare/media-runtime.log'}});
try{
  let ready=false;for(let i=0;i<60;i++){if(child.exitCode!==null)break;try{if((await fetch('http://127.0.0.1:8788')).status===422){ready=true;break;}}catch{}await delay(1000);}assert.ok(ready,'Isolated workerd did not start');
  const fixtures=syntheticImages(),text=Buffer.from('GPS\0SYNTHETIC-CONTROL'),chunk=Buffer.alloc(12+text.length);chunk.writeUInt32BE(text.length,0);chunk.write('tEXt',4);text.copy(chunk,8);chunk.writeUInt32BE(crc32(chunk.subarray(4,-4)),chunk.length-4);fixtures.png=Buffer.concat([fixtures.png.subarray(0,33),chunk,fixtures.png.subarray(33)]);
  for(const [format,bytes] of Object.entries(fixtures)){
    const mime='image/'+format,r=await fetch('http://127.0.0.1:8788',{method:'POST',headers:{'content-type':mime},body:bytes});assert.equal(r.status,200,`workerd ${format}`);const output=new Uint8Array(await r.arrayBuffer());assert.ok(!Buffer.from(output).includes(Buffer.from('GPS')));const verified=PhotonImage.new_from_byteslice(output);try{assert.equal(verified.get_width(),64);assert.equal(verified.get_height(),48);}finally{verified.free();}console.log(`PASS isolated workerd ${format} raster verification and metadata removal`);
  }
  for(const [bytes,mime] of [[fixtures.png,'image/jpeg'],[fixtures.png.subarray(0,40),'image/png'],[Buffer.from('<svg/>'),'image/svg+xml']]){assert.equal((await fetch('http://127.0.0.1:8788',{method:'POST',headers:{'content-type':mime},body:bytes})).status,422);}
  for(const [w,h] of [[64,48],[5000,4000]]){
    const raw=new Uint8Array(w*h*4);for(let i=3;i<raw.length;i+=4)raw[i]=255;
    const image=new PhotonImage(raw,w,h);let bytes;try{bytes=image.get_bytes();}finally{image.free();}
    const r=await fetch('http://127.0.0.1:8788',{method:'POST',headers:{'content-type':'image/png'},body:bytes});assert.equal(r.status,200,`workerd valid ${w}x${h}`);assert.equal(r.headers.get('x-width'),String(w));assert.equal(r.headers.get('x-height'),String(h));console.log(`PASS isolated workerd PNG decode and metadata removal ${w}x${h}`);
  }
}finally{child.kill();}
