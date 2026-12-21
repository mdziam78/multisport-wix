import { mkdirSync, writeFileSync } from "node:fs";
import nextEnv from "@next/env";
import { execFileSync } from "node:child_process";

nextEnv.loadEnvConfig(process.cwd(), false, { info() {}, error() {} });
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const flowSecret = process.env.AUTH_FLOW_SECRET;
if (!url?.startsWith("https://") || !key?.startsWith("sb_publishable_")) {
  throw new Error("Brak konfiguracji deweloperskiego Supabase dla PREVIEW.");
}
if (!flowSecret || flowSecret.length < 32) throw new Error("Brak AUTH_FLOW_SECRET dla PREVIEW.");
mkdirSync(".cloudflare", { recursive: true });
const commit = process.env.GITHUB_SHA ?? execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
if (!/^[a-f0-9]{40}$/.test(commit)) throw new Error("Nieprawidłowy commit PREVIEW.");
writeFileSync(".cloudflare/preview-build.json", JSON.stringify({ commit }));
writeFileSync(".cloudflare/preview-secrets.json", JSON.stringify({
  NEXT_PUBLIC_SUPABASE_URL: url,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key,
  AUTH_FLOW_SECRET: flowSecret,
}), { mode: 0o600 });
