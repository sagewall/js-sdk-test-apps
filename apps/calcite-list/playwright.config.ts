import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.browser.ts",
  use: {
    baseURL: "http://127.0.0.1:5187",
    browserName: "chromium",
    headless: true,
    viewport: { width: 1280, height: 800 },
  },
  webServer: {
    command: "vp run dev --host 127.0.0.1 --port 5187 --strictPort --bypass-lock",
    url: "http://127.0.0.1:5187",
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
