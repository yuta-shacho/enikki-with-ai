import { test } from "@e2e-dev/web";

import { saveLogin } from "../saved-login";

const fiveMinutes = 5 * 60_000;
// 時間切れのあとに空のページへ移る分だけ、ログインを待つ時間より長くする
const limit = fiveMinutes + 60_000;

// 開いたブラウザで、人がログインする
test("手でログインして、その状態を保存する", { timeout: limit }, async ({ app, browser }) => {
  await app.open("/login");
  // 着く画面は決め打ちしない。/ は、ホームを作ると転送だけになる（docs/screen-design.md の1章）
  const loggedIn = new RegExp(`^${app.baseUrl}/(?!login|api/)`);
  try {
    await browser.waitForURL(loggedIn, { timeout: fiveMinutes });
  } catch (error) {
    // テストが落ちると、e2e は画面の文字と画像をファイルに残す。入力中のメールアドレスや確認コードが入らないように、空のページへ移す
    await browser.goto("about:blank");
    throw error;
  }
  await saveLogin(browser);
});
