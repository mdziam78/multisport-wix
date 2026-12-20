import type { MetadataRoute } from "next";

// This repository currently serves development/preview only.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
