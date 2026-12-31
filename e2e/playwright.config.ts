import { defineConfig } from "@playwright/test"

/** WebKit, because the windows of the app are WebKit: with a press it does other things than Chromium. */
export default defineConfig({
  testDir: ".",
  outputDir: "results",
  timeout: 40_000,
  expect: { timeout: 6_000 },
  // Each test has an app of its own, and somebody works on this Mac meanwhile.
  workers: 2,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: [["list"]],
  use: { browserName: "webkit", baseURL: "http://localhost:5190", viewport: { width: 480, height: 640 }, locale: "en-US", screenshot: "only-on-failure", trace: "retain-on-failure" },
  webServer: { command: "npx vite preview --port 5190 --strictPort", cwd: "..", url: "http://localhost:5190/settings.html", reuseExistingServer: false },
})
