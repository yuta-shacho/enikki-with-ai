// shortcut: void init の見本の画面を開いている。最初の画面を作ったら、その場面のテストに置き換える
import { expect, test } from "@playwright/test";

test("トップの画面が開く", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Welcome to Void" })).toBeVisible();
});
