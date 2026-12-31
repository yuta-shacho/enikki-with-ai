import { expect, test } from "@playwright/test";

test("ログインせずに / を開くと、ログイン画面へ移る", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL("/login?next=%2F");
  await expect(page.getByRole("button", { name: "GitHub でログイン" })).toBeVisible();
});

test("知らない URL を開くと、「ページが見つかりません」が 404 で出る", async ({ page }) => {
  const response = await page.goto("/unknown");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "ページが見つかりません" })).toBeVisible();
});
