import { test } from "@e2e-dev/web";
import { expect } from "e2e";

test("まちがった URL を開いても、ログインの画面まで進める", async ({
  agent,
  app,
  browser,
  screen,
}) => {
  await app.open("/unknown");
  await agent.act("画面の案内にしたがって、GitHub でログインするボタンがある画面まで進む");
  // できたかどうかは AI に決めさせず、locator で確かめる
  await expect(browser).toHaveURL("/login?next=%2F");
  await expect(screen.getByRole("button", "GitHub でログイン")).toBeVisible();
});
