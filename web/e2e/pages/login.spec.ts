import { expect, test } from "@playwright/test";

for (const [name, url] of [
  ["GitHub", "https://github.com/login/oauth/authorize"],
  ["Google", "https://accounts.google.com/o/oauth2/v2/auth"],
] as const) {
  test(`「${name} でログイン」を押すと、${name} の画面へ移る`, async ({ page }) => {
    // 本物の画面は開かない
    await page.route(`${url}?*`, (route) => route.fulfill({ body: name }));
    await page.goto("/");
    await page.getByRole("link", { name: "ログイン" }).click();
    await page.getByRole("button", { name: `${name} でログイン` }).click();
    await page.waitForURL(`${url}?*`);
  });
}

test("ボタンを押したときに通信が切れていると、そのことが出る", async ({ page }) => {
  await page.route("**/api/auth/sign-in/social", (route) => route.abort());
  await page.goto("/login");
  await page.getByRole("button", { name: "GitHub でログイン" }).click();
  await expect(page.getByRole("alert")).toHaveText(
    "ログインできませんでした。もう一度お試しください。",
  );
});

test("ログインに失敗して戻ると、そのことが出る", async ({ page }) => {
  await page.goto("/login?error=access_denied");
  await expect(page.getByRole("alert")).toHaveText(
    "ログインできませんでした。もう一度お試しください。",
  );
});
