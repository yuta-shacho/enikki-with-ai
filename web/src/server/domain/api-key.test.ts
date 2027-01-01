import { afterEach, expect, it, vi } from "vite-plus/test";

import { generateApiKey, hashApiKey } from "./api-key";

afterEach(() => vi.restoreAllMocks());

it("キーは英字64文字で、作るたびに変わる", () => {
  const key = generateApiKey();
  expect(key).toMatch(/^[A-Za-z]{64}$/);
  expect(generateApiKey()).not.toBe(key);
});

it("0から255のバイトが同じ回数だけ来れば、52の文字も同じ回数だけ出る", () => {
  let next = 0;
  vi.spyOn(crypto, "getRandomValues").mockImplementation((bytes) =>
    Object.assign(
      bytes,
      Array.from({ length: bytes.byteLength }, () => next++ % 256),
    ),
  );
  // 13個のキーは832文字で、52の文字が16回ずつになる
  const keys = Array.from({ length: 13 }, generateApiKey);
  const letters = Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz");
  expect(Array.from(keys.join("")).sort()).toEqual(
    letters.flatMap((letter) => Array.from(letter.repeat(16))),
  );
});

it("ハッシュは SHA-256 を base64url にした43文字になる", async () => {
  // printf abc | openssl dgst -sha256 -binary | base64 の結果を、base64url に直したもの
  expect(await hashApiKey("abc")).toBe("ungWv48Bz-pBQUDeXa4iI7ADYaOWF3qctBD_YfIAFa0");
});
