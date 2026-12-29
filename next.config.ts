import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ['@cf-wasm/photon'],
  // AGENTS.md is an owner-approved governance document; Next.js must not rewrite it.
  agentRules: false,
  logging: { incomingRequests: { ignore: [/\/auth\/confirm(?:\?|$)/] }, serverFunctions: false },
  async headers() {
    return [{ source:'/p/:path*', headers:[{key:'Cache-Control',value:'no-store'},{key:'X-Content-Type-Options',value:'nosniff'}] },
      { source:'/p-pro/:path*', headers:[{key:'Cache-Control',value:'no-store'},{key:'X-Content-Type-Options',value:'nosniff'}] },{
      source: "/:path*",
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive, nosnippet" }],
    }];
  },
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
