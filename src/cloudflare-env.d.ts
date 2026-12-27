import '../.cloudflare/worker-configuration.d.ts';
declare global {
  interface CloudflareEnv extends Env { MEDIA_CAPABILITY?: string; }
}
export {};
