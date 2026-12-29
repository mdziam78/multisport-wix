import { defineConfig } from "@playwright/test";

const hosted = process.env.PLAYWRIGHT_PREVIEW === '1';

export default defineConfig({
  testDir: "./tests",
  testIgnore: ["**/auth-live.spec.ts", "**/sites-validation.test.mjs", "**/page-validation.test.mjs", "**/dashboard-model.test.mjs", "**/builder-model.test.mjs", "**/publish-model.test.mjs"],
  timeout: 60000,
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: hosted ? 'https://multisport-wix-preview.mdziam.workers.dev' : "http://localhost:3000",
    browserName: "chromium",
    trace: hosted ? 'off' : "retain-on-failure",
  },
  reporter: "list",
});
