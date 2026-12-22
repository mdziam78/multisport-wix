import { execFileSync } from "node:child_process";
// Capture CLI output in memory; never echo local secret/service keys or status.
const status=JSON.parse(execFileSync("npx",["--yes","supabase@3.1.0","status","-o","json"],{encoding:"utf8",stdio:["ignore","pipe","pipe"]}));
const key=status.PUBLISHABLE_KEY??status.ANON_KEY??status.publishable_key??status.anon_key??status.api?.publishable_key??status.api?.anon_key;
if(!key){console.error("Missing local publishable key. Status fields:",Object.keys(status));process.exit(1);}
process.env.SITES_LOCAL_PUBLISHABLE_KEY=key;
await import("./sites-local.mjs");
