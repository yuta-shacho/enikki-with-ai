import { existsSync, readFileSync, writeFileSync } from "node:fs";

import { test as base } from "@e2e-dev/web";
import type { Browser, Cookie } from "@e2e-dev/web";

// e2e の session.save() は1回の実行が終わると消えるので、Cookie を自分でファイルに残す
const file = new URL("../.e2e-login.json", import.meta.url);

export const saveLogin = async (browser: Browser) => {
  // URL を渡さないと、GitHub や Google の Cookie まで入る
  const cookies = await browser.cookies("/");
  // 期限はサーバーが持つ。使っていれば延びるので、保存したときの期限は残さない
  const data = cookies.map((cookie) => ({ ...cookie, expires: undefined }));
  writeFileSync(file, JSON.stringify(data), { mode: 0o600 });
};

/** `loginUser` を受け取るテストは、保存したログインで始まる。保存していなければ飛ばす（docs/testing.md の5章） */
export const test = base.extend<{ loginUser: { name: string } }>({
  loginUser: async ({ browser, request }, provide) => {
    base.skip(!existsSync(file), "ログインを保存していない。`vp run e2e:login` で保存する");
    // oxlint-disable-next-line typescript/no-unsafe-assignment -- 中身は setCookies が確かめる
    const cookies: Array<Cookie> = JSON.parse(readFileSync(file, "utf8"));
    await browser.setCookies(cookies);
    const response = await request.get("/api/auth/get-session", {
      headers: { cookie: cookies.map(({ name, value }) => `${name}=${value}`).join("; ") },
    });
    const session = await response.json<{ user: { name: string } } | null>();
    if (session === null) {
      throw new Error(
        "5173 番で動いている `vp dev` では、保存したログインが使えない。別のワークツリーの `vp dev` なら、止めてやり直す。そうでなければ切れているので、`vp run e2e:login` で保存し直す",
      );
    }
    await provide(session.user);
  },
});
