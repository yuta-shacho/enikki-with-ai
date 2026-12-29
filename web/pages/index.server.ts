import { defineHandler } from "void";
import type { InferProps } from "void";

import { requireUser } from "../src/server/require-user";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler((c) => ({ userName: requireUser(c).name }));
