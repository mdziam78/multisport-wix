import { createClient } from "@supabase/supabase-js";
import nextEnv from "@next/env";
import { createInterface, emitKeypressEvents } from "node:readline";
import { mkdirSync, writeFileSync } from "node:fs";
import { readFileSync } from 'node:fs';
import { runSiteSuite } from "./sites-api.mjs";
import { runPageCorpus } from './page-api.mjs';
import { runPrivatePageBrowser } from './page-browser.mjs';

nextEnv.loadEnvConfig(process.cwd());
const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if(!url||!key||new URL(url).origin!=="https://mqghzirkukunddwlktig.supabase.co"||new URL(url).pathname!=="/"||!key.startsWith("sb_publishable_"))
  throw new Error("This test requires the dedicated PREVIEW public configuration.");
const nativeInput=process.argv.includes('--credentials-stdin');
if(!process.stdin.isTTY&&!nativeInput) throw new Error("Use the native local test dialog or an interactive terminal. Never paste passwords into chat.");

async function line(question){
  const rl=createInterface({input:process.stdin,output:process.stdout});
  const value=await new Promise(resolve=>rl.question(question,resolve));rl.close();return value.trim();
}
async function password(question){
  process.stdout.write(question);emitKeypressEvents(process.stdin);process.stdin.setRawMode(true);process.stdin.resume();
  return new Promise((resolve,reject)=>{
    let value="";
    const handler=(text,key)=>{
      if(key?.ctrl&&key.name==="c"){finish();reject(new Error("Test cancelled"));}
      else if(key?.name==="return"){finish();resolve(value);}
      else if(key?.name==="backspace"){if(value){value=value.slice(0,-1);process.stdout.write("\b \b");}}
      else if(text&&!key?.ctrl&&!key?.meta&&!text.includes("\u001b")){value+=text;process.stdout.write("*".repeat([...text].length));}
    };
    const finish=()=>{process.stdin.off("keypress",handler);process.stdin.setRawMode(false);process.stdin.pause();process.stdout.write("\n");};
    process.stdin.on("keypress",handler);
  });
}
function client(){return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
  global:{fetch:(input,init)=>fetch(input,{...init,cache:"no-store"})}});}
const startedAt=new Date().toISOString();
const clients=[];
let report;
let stage='login';
try{
  // Native helper supplies an anonymous local pipe: no files, environment
  // variables, arguments, console echo or clipboard contain credentials.
  const credentials=nativeInput?JSON.parse(readFileSync(0,'utf8')):null;
  console.log("MS-03-03: dedicated hosted PREVIEW Supabase. Two different confirmed synthetic accounts only.");
  console.log("The suite creates/edits their test sites and withdraws its publication. No customers or production.");
  if(nativeInput?credentials?.consent!==true:await line("Type TEST to continue: ")!=="TEST") throw new Error("Test cancelled");
  for(const [index,label] of ['A','B'].entries()){
    const email=nativeInput?credentials.accounts?.[index]?.email:await line(`Test account ${label} email: `);
    let secret=nativeInput?credentials.accounts?.[index]?.password:await password(`Test account ${label} password (masked, memory only): `);
    if(typeof email!=='string'||typeof secret!=='string') throw new Error('Test cancelled');
    const sdk=client();
    const result=await sdk.auth.signInWithPassword({email,password:secret});secret="";
    if(nativeInput) credentials.accounts[index].password='';
    if(result.error) throw new Error(`Account ${label}: normal Auth login failed (${result.error.code??"unknown"}).`);
    clients.push(sdk);
  }
  const browserOptions={origin:'http://localhost:3000',url,key};
  const initial=await clients[0].rpc('site_get');
  stage='legacy-browser';
  if(initial.data?.draft.payload._test==='MS-03-02') await runPrivatePageBrowser(clients[0],clients[1],{...browserOptions,phase:'legacy'});
  stage='site-suite';
  const result=await runSiteSuite(clients[0],clients[1],client());
  stage='page-corpus';
  const corpusCount=await runPageCorpus(clients[0],client());
  stage='private-browser';
  const privateBrowser=await runPrivatePageBrowser(clients[0],clients[1],browserOptions);
  report={contract:'MS-03-03',status:"passed",environment:"hosted PREVIEW Supabase; private UI on LOCAL Next using real hosted sessions",startedAt,finishedAt:new Date().toISOString(),count:result.count,checks:result.checks,corpusCount,privateBrowserChecks:privateBrowser.count};
}catch(error){
  // AssertionError may include a document/identifier diff. Report only known
  // generic prefixes, never the full exception, stack, session or response.
  const raw=error instanceof Error?error.message:"";
  const message=raw.match(/^RPC [a-z_]+ failed \([A-Za-z0-9_]+\)/)?.[0]
    ?? raw.match(/^Account [AB]: normal Auth login failed \([A-Za-z0-9_]+\)\./)?.[0]
    ?? (raw==="Test cancelled"?raw:"Hosted sites assertion failed; no response data logged.");
  console.error(message);
  report={contract:'MS-03-03',status:"failed",stage,environment:"hosted PREVIEW Supabase",startedAt,finishedAt:new Date().toISOString(),message};
  process.exitCode=1;
}finally{
  for(const sdk of clients) await sdk.auth.signOut({scope:"local"});
  mkdirSync(".cloudflare",{recursive:true});
  writeFileSync(".cloudflare/sites-preview-result.json",JSON.stringify(report,null,2));
  console.log(`Hosted test ${report.status}. Safe summary: .cloudflare/sites-preview-result.json`);
}
