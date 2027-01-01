import { expect, it } from "vite-plus/test";

import { hashApiKey } from "../domain/api-key";
import type { ApiKey } from "../domain/api-key";
import { issueApiKey } from "./issue-api-key";

it("返したキーのハッシュと作った日時だけを、その利用者に保存する", async () => {
  const saved = new Map<string, ApiKey>();
  const store = {
    save: async (apiKey: ApiKey) => {
      saved.set(apiKey.userId, apiKey);
    },
  };
  const now = new Date("2026-11-07T12:00:00Z");
  const key = await issueApiKey(store, "user-a", now);
  expect([...saved.values()]).toEqual([
    { userId: "user-a", keyHash: await hashApiKey(key), createdAt: now },
  ]);
});
