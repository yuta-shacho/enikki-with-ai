import { defineHandler } from "void";
import type { InferProps } from "void";
import { getUser } from "void/auth";

import { toLoginPath, toNextPath } from "../src/server/next-path";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler((c) => {
  const next = toNextPath(c.req.query("next"));
  if (getUser()) {
    return c.redirect(new URL(next, c.req.url));
  }
  return {
    next,
    // 途中でやめたときや失敗したときは、Better Auth がここへ error を付けて戻す
    retryPath: toLoginPath(next),
    failed: c.req.query("error") !== undefined,
  };
});
