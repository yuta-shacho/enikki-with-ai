import { generateApiKey, hashApiKey } from "../domain/api-key";
import type { ApiKeyStore } from "../domain/api-key";

/** 新しいキーを作り、ハッシュだけを保存する。前のキーは使えなくなる。返すキーはどこにも残らないので、もう一度は出せない */
export async function issueApiKey(store: ApiKeyStore, userId: string, now: Date): Promise<string> {
  const key = generateApiKey();
  await store.save({ userId, keyHash: await hashApiKey(key), createdAt: now });
  return key;
}
