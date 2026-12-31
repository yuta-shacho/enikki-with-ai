import type { CloudContext } from "void";
import { requireAuth } from "void/auth";

import { toLoginPath } from "./next-path";

/** ログインが要る画面の loader と action で最初に呼ぶ。ログインしていなければ、ログイン画面へ転送して処理を止める */
export function requireUser(c: CloudContext) {
  const { pathname, search } = new URL(c.req.url);
  return requireAuth(c, { throwRedirect: toLoginPath(pathname + search) });
}
