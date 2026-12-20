import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Current app needs no ISR, R2, KV, queues or Durable Objects.
export default defineCloudflareConfig();
