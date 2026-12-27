import {mkdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
mkdirSync('.cloudflare',{recursive:true});
const r=spawnSync(process.execPath,['node_modules/wrangler/bin/wrangler.js','types','.cloudflare/worker-configuration.d.ts','--include-runtime=false','--include-main-module=false'],{stdio:'inherit',env:{...process.env,WRANGLER_LOG_PATH:resolve('.cloudflare/wrangler-types.log')}});
process.exit(r.status??1);
