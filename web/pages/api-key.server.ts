import { defineHandler } from "void";
import type { InferProps } from "void";

import { apiKeyCreatedAtResolver, apiKeyStore } from "../src/server/adapter/d1-api-key";
import { toJstDate } from "../src/server/domain/jst-date";
import { requireUser } from "../src/server/require-user";
import { issueApiKey } from "../src/server/usecase/issue-api-key";

declare module "void" {
  interface CloudContextVariables {
    /** 作ったばかりの API キー。void は action の返り値を画面に渡さないので、これで loader に渡す */
    newApiKey?: string;
  }
}

export type Props = InferProps<typeof loader>;

// action のあとにも動き、作ったばかりのキーを1回だけ画面に渡す
export const loader = defineHandler(async (c) => {
  const { id } = requireUser(c);
  const createdAt = await apiKeyCreatedAtResolver.findCreatedAt(id);
  return { newKey: c.get("newApiKey"), createdOn: createdAt && toJstDate(createdAt) };
});

export const action = defineHandler(async (c) => {
  const { id } = requireUser(c);
  c.set("newApiKey", await issueApiKey(apiKeyStore, id, new Date()));
});
