// shortcut: void init の見本の画面と API を開いている。最初の画面を作ったら、その場面のテストに置き換える
import { expect, test } from "@playwright/test";

test("トップの画面が開く", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Welcome to Void" })).toBeVisible();
});

test("API が JSON を返す", async ({ request }) => {
  const response = await request.get("/api/hello");
  expect(response.status()).toBe(200);
  expect(await response.json()).toMatchObject({ message: "Hello from Void" });
});
