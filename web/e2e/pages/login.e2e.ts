import { expect } from "e2e";

import { test } from "../saved-login";

for (const [name, url] of [
  ["GitHub", "https://github.com/login/oauth/authorize"],
  ["Google", "https://accounts.google.com/o/oauth2/v2/auth"],
] as const) {
  test(`「${name} でログイン」を押すと、${name} の画面へ移る`, async ({ app, browser, screen }) => {
    // 本物の画面は開かない
    await browser.route(`${url}?*`, (route) => route.fulfill({ body: name }));
    await app.open("/login");
    await screen.getByRole("button", `${name} でログイン`).click();
    await browser.waitForURL(`${url}?*`);
  });
}

test("ボタンを押したときに通信が切れていると、そのことが出る", async ({ app, browser, screen }) => {
  await browser.route("**/api/auth/sign-in/social", (route) => route.abort());
  await app.open("/login");
  await screen.getByRole("button", "GitHub でログイン").click();
  await expect(screen.getByRole("alert")).toHaveText(
    "ログインできませんでした。もう一度お試しください。",
  );
});

test("ログインに失敗して戻ると、そのことが出る", async ({ app, screen }) => {
  await app.open("/login?error=access_denied");
  await expect(screen.getByRole("alert")).toHaveText(
    "ログインできませんでした。もう一度お試しください。",
  );
});

test("ログインしたまま /login を開くと、/ へ移る", async ({ app, browser, loginUser, screen }) => {
  await app.open("/login");
  await expect(browser).toHaveURL("/");
  await expect(screen.getByText(`${loginUser.name} さんでログインしています。`)).toBeVisible();
});
