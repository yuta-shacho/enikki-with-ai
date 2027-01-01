import { test } from "@e2e-dev/web";

import { saveLogin } from "../saved-login";

const fiveMinutes = 5 * 60_000;

// 開いたブラウザで、人がログインする
test("手でログインして、その状態を保存する", { timeout: fiveMinutes }, async ({ app, browser }) => {
  await app.open("/login");
  // 着く画面は決め打ちしない。/ は、ホームを作ると転送だけになる（docs/screen-design.md の1章）
  await browser.waitForURL(new RegExp(`^${app.baseUrl}/(?!login|api/)`), { timeout: 0 });
  await saveLogin(browser);
});
