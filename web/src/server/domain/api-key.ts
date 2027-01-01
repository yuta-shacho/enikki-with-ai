import { z } from "zod";

const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const keyLength = 64;
// 1バイト（0〜255）を52で割った余りをそのまま使うと、先に並ぶ文字が出やすくなる。割り切れない分のバイトは捨てる
const usableBytes = 256 - (256 % letters.length);

const ApiKeyHash = z
  .string()
  .regex(/^[\w-]{43}$/)
  .brand<"ApiKeyHash">();

/** キーの SHA-256 を base64url にした43文字。`hashApiKey` でしか作れないので、キーそのものを保存すると型が合わない */
export type ApiKeyHash = z.infer<typeof ApiKeyHash>;

/** D1 に置く API キー。利用者ごとに1つで、キーそのものは持たない */
export type ApiKey = Readonly<{ userId: string; keyHash: ApiKeyHash; createdAt: Date }>;

export type ApiKeyStore = Readonly<{
  /** すでにあれば置きかえる */
  save: (apiKey: ApiKey) => Promise<void>;
}>;

export type ApiKeyCreatedAtResolver = Readonly<{
  findCreatedAt: (userId: string) => Promise<Date | undefined>;
}>;

/** 英字64文字の新しいキーを作る */
export function generateApiKey(): string {
  let key = "";
  while (key.length < keyLength) {
    const bytes = crypto.getRandomValues(new Uint8Array(keyLength - key.length));
    key += Array.from(bytes)
      .filter((byte) => byte < usableBytes)
      .map((byte) => letters[byte % letters.length])
      .join("");
  }
  return key;
}

export async function hashApiKey(key: string): Promise<ApiKeyHash> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
  const base64 = btoa(String.fromCharCode(...new Uint8Array(digest)));
  return ApiKeyHash.parse(base64.replaceAll("+", "-").replaceAll("/", "_").replace("=", ""));
}
