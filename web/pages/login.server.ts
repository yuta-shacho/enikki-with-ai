import { defineHandler } from "void";
import type { InferProps } from "void";

export type Props = InferProps<typeof loader>;

// 途中でやめたときや失敗したときは、Better Auth が error を付けてここへ戻す
export const loader = defineHandler((c) => ({ failed: c.req.query("error") !== undefined }));
