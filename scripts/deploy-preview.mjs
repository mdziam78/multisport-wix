import { readFileSync,writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const { commit } = JSON.parse(readFileSync(".cloudflare/preview-build.json", "utf8"));
if (!/^[a-f0-9]{40}$/.test(commit)) throw new Error("Nieprawidłowy commit PREVIEW.");
if(!process.env.MEDIA_CAPABILITY || !/^[A-Za-z0-9_-]{43,}$/.test(process.env.MEDIA_CAPABILITY)) throw new Error('Missing private media capability; deployment stopped.');
const secrets=JSON.parse(readFileSync('.cloudflare/preview-secrets.json','utf8'));
secrets.MEDIA_CAPABILITY=process.env.MEDIA_CAPABILITY;
writeFileSync('.cloudflare/preview-secrets.json',JSON.stringify(secrets),{mode:0o600});
const result = spawnSync(process.execPath, [
  "node_modules/wrangler/bin/wrangler.js", "deploy", "--env", "preview", "--strict",
  "--secrets-file", ".cloudflare/preview-secrets.json",
  "--var", `APP_GIT_SHA:${commit}`, "--var", "APP_ENV:preview",
  "--message", `MS-01-03-PREVIEW-${commit}`,
], { stdio: "inherit" });
process.exit(result.status ?? 1);
