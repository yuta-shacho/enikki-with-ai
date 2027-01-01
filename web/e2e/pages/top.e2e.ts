import { test } from "@e2e-dev/web";
import { expect } from "e2e";

test("ログインせずに / を開くと、ログイン画面へ移る", async ({ app, browser, screen }) => {
  await app.open("/");
  await expect(browser).toHaveURL("/login?next=%2F");
  await expect(screen.getByRole("button", "GitHub でログイン")).toBeVisible();
});

test("知らない URL を開くと、「ページが見つかりません」が 404 で出る", async ({
  app,
  browser,
  screen,
}) => {
  const response = browser.waitForResponse("/unknown");
  await app.open("/unknown");
  expect((await response).status).toBe(404);
  await expect(screen.getByRole("heading", "ページが見つかりません")).toBeVisible();
});
