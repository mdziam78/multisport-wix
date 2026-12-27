// Run once locally. Only the SHA-256 digest is printed; the bearer value never
// enters a command argument or tool output. Existing files are never rotated implicitly.
import {randomBytes,createHash} from 'node:crypto';
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const path='.cloudflare/media-capability.json';mkdirSync('.cloudflare',{recursive:true});
if(!existsSync(path))writeFileSync(path,JSON.stringify({MEDIA_CAPABILITY:randomBytes(32).toString('base64url')}),{mode:0o600,flag:'wx'});
const {MEDIA_CAPABILITY:token}=JSON.parse(readFileSync(path,'utf8'));
if(!/^[A-Za-z0-9_-]{43}$/.test(token))throw new Error('Invalid local media capability');
console.log('MEDIA_CAPABILITY_SHA256='+createHash('sha256').update(token).digest('hex'));
if(process.argv.includes('--github')){
  const r=spawnSync('gh',['secret','set','MEDIA_CAPABILITY','--repo','mdziam78/multisport-wix'],{input:token,stdio:['pipe','ignore','pipe']});
  if(r.status!==0)throw new Error('GitHub secret update failed; details withheld');
  console.log('GitHub MEDIA_CAPABILITY configured; value not logged.');
}
