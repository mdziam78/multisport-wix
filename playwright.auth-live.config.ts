import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

export default defineConfig(base, {
  testMatch: "**/auth-live.spec.ts",
  testIgnore: [],
  timeout: 1_200_000,
  use: { baseURL: process.env.AUTH_TEST_BASE_URL ?? "http://localhost:3000", trace: "off", screenshot: "off", video: "off" },
});
