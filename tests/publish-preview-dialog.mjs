// Ephemeral loopback UI for the real PREVIEW suite. Credentials stay in the
// browser/Node memory and the child's anonymous stdin pipe, never files/argv.
import {createServer} from 'node:http';
import {randomBytes} from 'node:crypto';
import {spawn} from 'node:child_process';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';

mkdirSync('.cloudflare',{recursive:true});
const csrf=randomBytes(32).toString('base64url'),nonce=randomBytes(24).toString('base64url');
const resultFile='.cloudflare/publication-preview-result.json';
let origin,child,running=false,previousRun,latest,started=false;
function readResult(){try{return JSON.parse(readFileSync(resultFile,'utf8'));}catch{return null;}}
function safeStatus(){
  const r=readResult();if(started&&r&&r.runId!==previousRun)latest=r;
  return {running,started,status:latest?.status??(running?'running':'ready'),stage:latest?.stage??'credentials-local-input',code:latest?.authDiagnostic?.code??null,api:latest?.api?.length??0,ui:latest?.ui?.length??0,addresses:latest?.status==='passed'?latest.addresses:null};
}
const html=()=>`<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MS-07-01 — test PREVIEW</title>
<style nonce="${nonce}">*{box-sizing:border-box}body{font:17px/1.5 system-ui,sans-serif;background:#f4f6f0;color:#171717;margin:0;padding:24px}main{max-width:680px;margin:auto;background:white;border:1px solid #ccd1c6;border-radius:20px;padding:32px}h1{font-size:26px;margin-top:0}fieldset{margin:20px 0;padding:20px;border:1px solid #bbc2b3;border-radius:12px}label{display:block;font-weight:600;margin:12px 0 6px}input[type=email],input[type=password]{width:100%;font:inherit;padding:12px;border:1px solid #747d69;border-radius:8px}button{font:inherit;font-weight:700;background:#20251a;color:#fff;padding:14px 22px;border:0;border-radius:10px;cursor:pointer}button:disabled{opacity:.55}input:focus-visible,button:focus-visible,a:focus-visible{outline:3px solid #487500;outline-offset:3px}.note{font-size:15px;color:#444d3a}#result{white-space:pre-line;padding:18px;border:1px solid #8e9b80;border-radius:10px;background:#f6f9f0;margin-top:22px;min-height:90px}input[type=checkbox]{width:20px;height:20px;vertical-align:middle}#links a{display:block;overflow-wrap:anywhere;margin-top:12px}</style>
<main><h1>MS-07-01 — test PREVIEW</h1><p>Podaj dwa różne, potwierdzone <strong>konta aplikacji Multisport PREVIEW</strong>. To nie są dane Cloudflare Access ani GitHub.</p><p class="note">Wyłącznie konta z danymi syntetycznymi. Test obejmuje publikację i uzgodnione FREE/PRO. Hasła pozostają tylko w pamięci na czas testu. Możesz normalnie wklejać i poprawiać tekst.</p>
<form id="credentials" method="post" action="/run" autocomplete="off"><fieldset><legend>Konto A</legend><label for="emailA">E-mail A</label><input id="emailA" type="email" autocomplete="off" required maxlength="254"><label for="passwordA">Hasło A</label><input id="passwordA" type="password" autocomplete="off" required maxlength="1024"></fieldset><fieldset><legend>Konto B</legend><label for="emailB">E-mail B</label><input id="emailB" type="email" autocomplete="off" required maxlength="254"><label for="passwordB">Hasło B</label><input id="passwordB" type="password" autocomplete="off" required maxlength="1024"></fieldset><label><input id="consent" type="checkbox" required> To kontrolowane konta do testów syntetycznych.</label><p><button id="run" type="submit" disabled>Uruchom test</button></p></form>
<div id="result" role="status" aria-live="polite">Gotowe do wpisania danych. Wynik pozostanie w tym oknie.</div><div id="links"></div><p class="note">Po poprawnym logowaniu otworzą się okna testowe. Przejdź w nich zwykłe Cloudflare Access. Wynik i przyczyna zatrzymania będą widoczne tutaj; to okno nie zamknie się automatycznie.</p></main>
<script nonce="${nonce}">
const form=document.querySelector('#credentials'),result=document.querySelector('#result'),run=document.querySelector('#run');let active=false;
const messages={'credentials-local-input':'Przygotowanie logowania…','login-A':'Logowanie konta A…','login-B':'Logowanie konta B…','confirmed-A':'Sprawdzanie potwierdzenia konta A…','confirmed-B':'Sprawdzanie potwierdzenia konta B…','distinct-identities':'Sprawdzanie, czy konta A/B są różne…','synthetic-baseline-A':'Sprawdzanie danych syntetycznych A…','synthetic-baseline-B':'Sprawdzanie danych syntetycznych B…','normal-access-sign-in':'Zaloguj się normalnie przez Cloudflare Access w otwartych oknach testowych.','page-and-media-baseline':'Test stron i prywatnych mediów…','full-current-site-engine-matrix':'Hostowana macierz A/B/anon: model, konflikty i snapshoty…'};
function render(s){active=s.running;run.disabled=active;for(const field of form.querySelectorAll('input'))field.disabled=active;run.textContent=s.started?'Spróbuj ponownie':'Uruchom test';if(!s.started)return;
 let message=messages[s.stage]??(s.stage.startsWith('operator-')?'Test oczekuje na uzgodnioną operację operatora. Nie zamykaj okna.':s.stage.startsWith('palettes-')?'Sprawdzanie szablonów i palet na trzech szerokościach…':'Trwa test publikacji…');
 if(!s.running&&s.status==='failed'){const account=s.stage==='login-B'?'B':'A';message=s.code==='invalid_credentials'?'Konto '+account+': Supabase odrzucił e-mail lub hasło. Sprawdź dane konta aplikacji PREVIEW, nie Cloudflare Access. Możesz poprawić je powyżej i spróbować ponownie.':s.code==='email_not_confirmed'?'Konto '+account+' wymaga potwierdzenia e-maila.':s.stage.startsWith('synthetic-baseline-')?'Test zatrzymany: istniejąca strona nie ma wymaganego oznaczenia danych syntetycznych. Nie zmieniono jej. Przekaż ten wynik w rozmowie.':'Test zatrzymany na etapie: '+s.stage+'. Bezpieczny raport zapisano. Nie przesyłaj danych kont w rozmowie.';}
 if(!s.running&&s.status==='passed'){message='PASS — test zakończony. Możesz wrócić do rozmowy.';const links=document.querySelector('#links');if(!links.childNodes.length&&s.addresses)for(const [kind,url] of Object.entries(s.addresses)){const a=document.createElement('a');a.textContent=kind.toUpperCase()+': '+url;a.href=url;a.target='_blank';a.rel='noopener noreferrer';links.append(a);}}
 result.textContent=message+String.fromCharCode(10)+'Zaliczone grupy API: '+s.api+' · UI: '+s.ui;
}
form.addEventListener('submit',async e=>{e.preventDefault();if(active)return;const accounts=[{email:form.emailA.value.trim(),password:form.passwordA.value},{email:form.emailB.value.trim(),password:form.passwordB.value}];if(accounts[0].email.toLowerCase()===accounts[1].email.toLowerCase()){result.textContent='Konta A i B muszą być różne.';return;}run.disabled=true;result.textContent='Uruchamianie testu…';try{const r=await fetch('/run',{method:'POST',headers:{'content-type':'application/json','x-local-test':${JSON.stringify(csrf)}},body:JSON.stringify({consent:document.querySelector('#consent').checked,accounts})});if(!r.ok)throw Error();form.passwordA.value='';form.passwordB.value='';for(const a of accounts)a.password='';render(await r.json());}catch{result.textContent='Nie uruchomiono testu. Możesz spróbować ponownie.';run.disabled=false;}});
setInterval(async()=>{try{render(await(await fetch('/status',{cache:'no-store'})).json());}catch{result.textContent='Utracono połączenie z lokalnym testem. Wynik pozostaje w bezpiecznym raporcie.';}},1000);
run.disabled=false;
</script></html>`;
const server=createServer(async(req,res)=>{
  const headers={'Cache-Control':'no-store','Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Content-Security-Policy':`default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`};
  const respond=(status,value,contentType)=>{res.writeHead(status,{...headers,...(contentType?{'Content-Type':contentType}:{})});res.end(typeof value==='string'?value:JSON.stringify(value));};
  if(req.headers.host!==new URL(origin).host||req.headers['sec-fetch-site']==='cross-site')return respond(403,{error:'origin'});
  if(req.method==='GET'&&req.url==='/')return respond(200,html(),'text/html; charset=utf-8');
  if(req.method==='GET'&&req.url==='/status')return respond(200,safeStatus());
  if(req.method!=='POST'||req.url!=='/run'||req.headers.origin!==origin||req.headers['x-local-test']!==csrf||req.headers['content-type']!=='application/json')return respond(403,{error:'origin'});
  if(running)return respond(409,{error:'running'});
  try{
    let bytes=0,body='';for await(const chunk of req){bytes+=chunk.length;if(bytes>16384)throw Error();body+=chunk;}
    const data=JSON.parse(body);body='';if(data.consent!==true||data.accounts?.length!==2||data.accounts.some(a=>typeof a.email!=='string'||a.email.length>254||typeof a.password!=='string'||!a.password||a.password.length>1024)||data.accounts[0].email.toLowerCase()===data.accounts[1].email.toLowerCase())throw Error();
    previousRun=readResult()?.runId;latest=null;started=true;running=true;
    child=spawn(process.execPath,['--disable-warning=MODULE_TYPELESS_PACKAGE_JSON','--experimental-strip-types','tests/publish-preview.mjs','--credentials-stdin'],{cwd:process.cwd(),windowsHide:true,stdio:['pipe','ignore','ignore']});
    child.once('error',()=>{running=false;latest={status:'failed',stage:'test-process-start'};});child.once('exit',()=>{safeStatus();running=false;});
    child.stdin.on('error',()=>{});child.stdin.end(JSON.stringify(data));for(const a of data.accounts)a.password='';respond(202,safeStatus());
  }catch{respond(422,{error:'input'});}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));origin='http://127.0.0.1:'+server.address().port;
const selfTest=process.argv.includes('--self-test');
if(!selfTest)writeFileSync('.cloudflare/publication-dialog-status.json',JSON.stringify({pid:process.pid,origin,startedAt:new Date().toISOString()}));
const browser=await chromium.launch({headless:selfTest}),page=await browser.newPage();await page.goto(origin);
if(selfTest){
  try{
    assert.equal(await page.locator('input[type=password]').count(),2);assert.equal(await page.locator('input[name]').count(),0);assert.equal(await page.locator('form').getAttribute('method'),'post');
    assert.equal(await page.locator('#run').isEnabled(),true,'Form script must run before enabling submit');
    for(const id of ['emailA','emailB'])await page.locator('#'+id).fill('synthetic@example.test');
    for(const id of ['passwordA','passwordB'])await page.locator('#'+id).fill('unused-local-fixture');await page.locator('#consent').check();await page.locator('#run').click();
    assert.ok((await page.locator('#result').textContent()).startsWith('Konta A i B'));assert.equal(new URL(page.url()).search,'');assert.equal(page.isClosed(),false);assert.equal(started,false);
    const denied=await page.request.post(origin+'/run',{headers:{origin:'https://evil.invalid','content-type':'application/json'},data:{consent:true,accounts:[]}});assert.equal(denied.status(),403);
    console.log('PASS local form: real script, masked fields, no named credentials/native URL fallback, visible validation, window retained, Origin/CSRF deny; no Auth login');
  }finally{await browser.close();server.close();}
}
browser.on('disconnected',()=>{if(child&&running)child.kill();server.close();});
