import nextEnv from '@next/env';
import {createClient} from '@supabase/supabase-js';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createInterface,emitKeypressEvents} from 'node:readline';
import {runPowerApi} from './power-api.mjs';
import {runEliteHostedBrowser} from './elite-hosted-browser.mjs';
import {runBuilderBrowser} from './builder-browser.mjs';
nextEnv.loadEnvConfig(process.cwd());
const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const nativeInput=process.argv.includes('--credentials-stdin');
const balance=process.argv.includes('--balance'), elite=process.argv.includes('--elite'),builder=process.argv.includes('--builder');
if([balance,elite,builder].filter(Boolean).length>1) throw new Error('Choose exactly one suite');
const variant=elite?'elite':balance?'balance':'power', contract=builder?'MS-05-01':elite?'MS-04-03':balance?'MS-04-02':'MS-04-01', label=builder?'BUILDER':variant.toUpperCase();
const browserTest=builder||elite&&process.argv.includes('--browser');
if(builder)process.title='MS-05-01 BUILDER PREVIEW A-B TEST';
if(elite)process.title='MS-04-03 ELITE PREVIEW A-B TEST';
if(url!=='https://mqghzirkukunddwlktig.supabase.co'||!key?.startsWith('sb_publishable_')||(!nativeInput&&!process.stdin.isTTY)) throw new Error('Use an interactive Node terminal or the native test dialog for the dedicated PREVIEW project. Never send passwords to chat.');
async function line(question) {
  const rl=createInterface({input:process.stdin,output:process.stdout});
  const value=await new Promise(resolve=>rl.question(question,resolve));rl.close();return value.trim();
}
async function password(question) {
  process.stdout.write(question);emitKeypressEvents(process.stdin);process.stdin.setRawMode(true);process.stdin.resume();
  return new Promise((resolve,reject)=>{
    let value='';
    const finish=()=>{process.stdin.off('keypress',handler);process.stdin.setRawMode(false);process.stdin.pause();process.stdout.write('\n');};
    const handler=(text,key)=>{
      if(key?.ctrl&&key.name==='c'){finish();reject(new Error('Test cancelled'));}
      else if(key?.name==='return'){finish();resolve(value);}
      else if(key?.ctrl&&key.name==='u'){process.stdout.write('\b \b'.repeat(Array.from(value).length));value='';}
      else if(key?.name==='backspace'){if(value){value=Array.from(value).slice(0,-1).join('');process.stdout.write('\b \b');}}
      else if(text&&!key?.ctrl&&!key?.meta&&!text.includes('\u001b')){value+=text;process.stdout.write('*'.repeat(Array.from(text).length));}
    };
    process.stdin.on('keypress',handler);
  });
}
const startedAt=new Date().toISOString(),clients=[];let stage='consent',report,apiCount,hostedUi,authDiagnostic;
function client(){return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{fetch:(input,init)=>fetch(input,{...init,cache:'no-store'})}});}
try {
  const credentials=nativeInput?JSON.parse(readFileSync(0,'utf8')):{consent:await line(`${contract}: controlled synthetic A/B accounts only. Type TEST: `)==='TEST',accounts:[]};
  if(!nativeInput&&credentials.consent) for(const label of ['A','B']) {stage=`credentials-${label}`;credentials.accounts.push({email:await line(`Test account ${label} email: `),password:await password(`Test account ${label} password (masked, Ctrl+U clears): `)});}
  if(credentials.consent!==true||credentials.accounts?.length!==2) throw new Error('Test cancelled');
  for(const entry of credentials.accounts) {
    stage=clients.length===0?'login-A':'login-B';
    const sdk=client();const result=await sdk.auth.signInWithPassword({email:entry.email,password:entry.password});entry.password='';
    if(result.error)authDiagnostic={code:['invalid_credentials','email_not_confirmed','over_request_rate_limit','user_banned','request_timeout'].includes(result.error.code)?result.error.code:'auth_request_failed',status:Number.isInteger(result.error.status)?result.error.status:null};
    else if(!result.data.user?.email_confirmed_at||result.data.user.is_anonymous)authDiagnostic={code:'confirmed_non_anonymous_identity_required'};
    if(result.error||!result.data.user?.email_confirmed_at||result.data.user.is_anonymous) throw new Error('Normal Auth login failed');clients.push(sdk);
  }
  if(builder){stage='builder-hosted';const result=await runBuilderBrowser(clients[0],clients[1],{origin:'https://multisport-wix-preview.mdziam.workers.dev',url,key,hosted:true});apiCount=result.api;hostedUi={status:'passed',count:result.ui};}
  else {stage='appearance-api';apiCount=await runPowerApi(clients[0],clients[1],client(),{variant});if(browserTest) {stage='private-hosted-ui';hostedUi=await runEliteHostedBrowser(clients[0],clients[1],{url,key});}}
  report={contract,status:'passed',environment:browserTest?'hosted PREVIEW API and protected private Worker UI':'hosted PREVIEW Supabase, ordinary A/B/anon API; no hosted browser claim',startedAt,finishedAt:new Date().toISOString(),count:apiCount,...(hostedUi?{hostedUi}:{})};
} catch (error) {
  report={contract,status:'failed',stage:stage+(error?.safeStage?':'+error.safeStage:''),environment:'hosted PREVIEW',startedAt,finishedAt:new Date().toISOString(),...(apiCount?{api:{status:'passed',count:apiCount}}:{}),...(builder&&Number.isInteger(error?.apiCount)?{api:{status:'partial',count:error.apiCount},hostedUi:{status:'partial',count:error.uiCount}}:{}),...(authDiagnostic?{authDiagnostic}:{}),message:`${label} hosted test failed; no credentials, response or assertion diff logged.`};process.exitCode=1;
} finally {
  for(const sdk of clients) await sdk.auth.signOut({scope:'local'});
  const path=`.cloudflare/${label.toLowerCase()}-preview-result.json`;
  mkdirSync('.cloudflare',{recursive:true});writeFileSync(path,JSON.stringify(report,null,2));
  console.log(`${label} hosted test ${report.status}. Safe summary: ${path}`);
}
