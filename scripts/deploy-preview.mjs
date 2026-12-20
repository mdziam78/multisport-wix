import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const { commit } = JSON.parse(readFileSync(".cloudflare/preview-build.json", "utf8"));
if (!/^[a-f0-9]{40}$/.test(commit)) throw new Error("Nieprawidłowy commit PREVIEW.");
const result = spawnSync(process.execPath, [
  "node_modules/wrangler/bin/wrangler.js", "deploy", "--strict",
  "--secrets-file", ".cloudflare/preview-secrets.json",
  "--var", `APP_GIT_SHA:${commit}`, "--var", "APP_ENV:preview",
  "--message", `MS-01-03-PREVIEW-${commit}`,
], { stdio: "inherit" });
process.exit(result.status ?? 1);
