import { test } from "@e2e-dev/web";
import { expect } from "e2e";

test("まちがった URL を開いても、ログインの画面まで進める", async ({
  agent,
  app,
  browser,
  screen,
}) => {
  await app.open("/unknown");
  await agent.act(
    "画面の案内にしたがって、GitHub でログインするボタンがある画面まで進む。画面にあるリンクとボタンだけを使い、URL を直接開いたり、前の画面へ戻ったりしない。進めなければ失敗にする",
    {
      // 文章で頼むだけでは、案内が消えても URL を直接開いて通ることがある
      onAction: ({ action }) => {
        if (action === "navigate" || action === "back") {
          throw new Error(`画面の案内を使わずに進んだ: ${action}`);
        }
      },
    },
  );
  // できたかどうかは AI に決めさせず、locator で確かめる
  await expect(browser).toHaveURL("/login?next=%2F");
  await expect(screen.getByRole("button", "GitHub でログイン")).toBeVisible();
});
