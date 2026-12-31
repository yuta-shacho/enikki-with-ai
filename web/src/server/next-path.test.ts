import { expect, it } from "vite-plus/test";

import { toLoginPath, toNextPath } from "./next-path";

it.each(["/", "/api-key", "/home/codex?week=2026-11-09&month=2026-11"])(
  "%s はそのまま戻り先になる",
  (next) => {
    expect(toNextPath(next)).toBe(next);
  },
);

it.each([
  undefined,
  "",
  "api-key",
  "https://evil.example",
  "javascript:alert(1)",
  "//evil.example",
  String.raw`/\evil.example`,
  "/\t/evil.example",
  "/\n/evil.example",
  "/.//evil.example",
  "//AAAAAAAAAAAAmailto:a@next.invalid/",
])("%j は / に置きかえる", (next) => {
  expect(toNextPath(next)).toBe("/");
});

it("クエリのついたパスを渡しても、ログイン画面から同じパスを取り出せる", () => {
  const next = "/home/codex?week=2026-11-09&month=2026-11";
  expect(new URL(toLoginPath(next), "http://localhost").searchParams.get("next")).toBe(next);
});
