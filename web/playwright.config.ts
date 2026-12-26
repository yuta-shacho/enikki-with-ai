import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  // CI で test.only が残っていたら落とす。一部のテストだけ回して緑になるのを防ぐ
  forbidOnly: !!process.env.CI,
  use: { baseURL: "http://localhost:5173" },
  // 手元で vp dev を起動していれば、それを使う
  webServer: { command: "vp dev", url: "http://localhost:5173", reuseExistingServer: true },
  projects: [
    // API のテストはブラウザを使わないので、ブラウザを入れていない CI でも回せる
    { name: "api", testDir: "e2e/api" },
    // 画面のテストはログインが要るので、手元だけで回す（docs/testing.md の5章）
    { name: "pages", testDir: "e2e/pages", use: { ...devices["Desktop Chrome"] } },
  ],
});
