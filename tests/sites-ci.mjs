import { execFileSync, spawn } from "node:child_process";
import { setTimeout as delay } from 'node:timers/promises';
// Capture CLI output in memory; never echo local secret/service keys or status.
const status=JSON.parse(execFileSync("npx",["--yes","supabase@3.1.0","status","-o","json"],{encoding:"utf8",stdio:["ignore","pipe","pipe"]}));
const key=status.PUBLISHABLE_KEY??status.ANON_KEY??status.publishable_key??status.anon_key??status.api?.publishable_key??status.api?.anon_key;
if(!key){console.error("Missing local publishable key. Status fields:",Object.keys(status));process.exit(1);}
process.env.SITES_LOCAL_PUBLISHABLE_KEY=key;
process.env.NEXT_PUBLIC_SUPABASE_URL='http://127.0.0.1:54321';
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=key;
delete process.env.APP_ENV;
execFileSync('npm',['run','build'],{stdio:'inherit',env:process.env});
const server=spawn('npm',['run','start','--','--hostname','127.0.0.1','--port','3000'],{stdio:'ignore',env:process.env,detached:true});
try {
  let ready=false;
  for(let i=0;i<60;i++) {try {if((await fetch('http://localhost:3000/logowanie')).ok){ready=true;break;}}catch{} await delay(1000);}
  if(!ready)throw new Error('Isolated Next server failed to start');
  process.env.PAGE_BROWSER_ORIGIN='http://localhost:3000';
  await import('./sites-local.mjs');
} finally {try {process.kill(-server.pid,'SIGTERM');}catch{server.kill();}}
