import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // AGENTS.md is an owner-approved governance document; Next.js must not rewrite it.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
