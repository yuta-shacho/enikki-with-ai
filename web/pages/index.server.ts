import { defineHandler } from "void";
import type { InferProps } from "void";
import { getUser } from "void/auth";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(() => ({ userName: getUser()?.name ?? null }));
