import { apiKeys } from "@schema";
import { afterAll, beforeAll, beforeEach, expect, it } from "vite-plus/test";
import { createDb } from "void/db";

import { userTable } from "../../../.void/better-auth-schema";
import { hashApiKey } from "../domain/api-key";
import { createApiKeyCreatedAtResolver, createApiKeyStore } from "./d1-api-key";
import { startLocalD1 } from "./local-d1";

let local: Awaited<ReturnType<typeof startLocalD1>>;
let db: ReturnType<typeof createDb>;

const first = new Date("2026-11-07T12:00:00Z");
const second = new Date("2026-11-10T12:00:00Z");

const user = (id: string) => ({
  id,
  name: id,
  email: `${id}@example.com`,
  createdAt: first,
  updatedAt: first,
});

beforeAll(async () => {
  local = await startLocalD1();
  db = createDb(local.d1);
  await db.insert(userTable).values([user("user-a"), user("user-b")]);
});

beforeEach(() => db.delete(apiKeys));

afterAll(() => local.dispose());

it("キーを作ると、その利用者の作った日時だけが読める", async () => {
  const keyHash = await hashApiKey("a");
  await createApiKeyStore(db).save({ userId: "user-a", keyHash, createdAt: first });
  expect(await db.select().from(apiKeys)).toEqual([
    { userId: "user-a", keyHash, createdAt: first },
  ]);
  const { findCreatedAt } = createApiKeyCreatedAtResolver(db);
  expect(await findCreatedAt("user-a")).toEqual(first);
  expect(await findCreatedAt("user-b")).toBeUndefined();
});

it("作り直すと、その利用者のハッシュと作った日時だけが置きかわる", async () => {
  const { save } = createApiKeyStore(db);
  const other = { userId: "user-b", keyHash: await hashApiKey("b"), createdAt: first };
  const remade = { userId: "user-a", keyHash: await hashApiKey("a2"), createdAt: second };
  await save({ userId: "user-a", keyHash: await hashApiKey("a1"), createdAt: first });
  await save(other);
  await save(remade);
  expect(await db.select().from(apiKeys).orderBy(apiKeys.userId)).toEqual([remade, other]);
});
