import { defineConfig, devices } from "@playwright/test";
import { backendUrl, frontendUrl } from "./e2e/environment.mjs";

export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  reporter: [["list"], ["html", { open: "never" }]],
  timeout: process.env.E2E_NEON_POC === "1" ? 90_000 : 45_000,
  use: { baseURL: frontendUrl, ...devices["Desktop Chrome"] },
  webServer: process.env.E2E_READY === "1" ? [
    {
      command: "java -jar target/liam-api-0.1.0-SNAPSHOT.jar --spring.profiles.active=" + (process.env.E2E_NEON_POC === "1" ? "neon-poc" : "e2e") + " --server.address=127.0.0.1 --server.port=8187",
      cwd: process.env.E2E_BACKEND_DIR,
      url: backendUrl + "/api/health",
      timeout: 180_000,
      stdout: "ignore",
      stderr: "pipe",
    },
    {
      command: "npm run dev -- --hostname 127.0.0.1 --port 3207",
      env: { LIAM_E2E: "1" },
      url: frontendUrl,
      timeout: 180_000,
      stdout: "ignore",
      stderr: "pipe",
    },
  ] : [],
});
