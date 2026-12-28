import { apiKeys, enikki, tokenUsages } from "@schema";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vite-plus/test";
import { createDb } from "void/db";

import { userTable } from "../../../.void/better-auth-schema";
import { startLocalD1 } from "./local-d1";

let local: Awaited<ReturnType<typeof startLocalD1>>;
let db: ReturnType<typeof createDb>;

const now = new Date("2026-11-07T12:00:00Z");

const user = (id: string) => ({
  id,
  name: id,
  email: `${id}@example.com`,
  createdAt: now,
  updatedAt: now,
});

const apiKey = (values: Partial<typeof apiKeys.$inferInsert> = {}) => ({
  userId: "user-a",
  keyHash: "hash-a",
  createdAt: now,
  ...values,
});

const enikkiRow = (values: Partial<typeof enikki.$inferInsert> = {}) => ({
  userId: "user-a",
  aiType: "claude_code",
  enikkiDate: "2026-11-07",
  body: "はじめての絵日記",
  imageKey: "user-a/claude_code/2026-11-07/image.webp",
  createdAt: now,
  updatedAt: now,
  ...values,
});

const tokenUsage = (values: Partial<typeof tokenUsages.$inferInsert> = {}) => ({
  userId: "user-a",
  aiType: "claude_code",
  usageDate: "2026-11-07",
  inputTokens: 1,
  cacheWriteTokens: 2,
  cacheReadTokens: 3,
  outputTokens: 4,
  createdAt: now,
  updatedAt: now,
  ...values,
});

// Drizzle は D1 のエラーを包むので、どの制約で断られたかは cause で確かめる
const rejectedBy = (constraint: string) => ({
  cause: expect.objectContaining({ message: expect.stringContaining(constraint) }),
});

beforeAll(async () => {
  local = await startLocalD1();
  db = createDb(local.d1);
  await db.insert(userTable).values([user("user-a"), user("user-b")]);
});

beforeEach(async () => {
  await db.batch([db.delete(apiKeys), db.delete(enikki), db.delete(tokenUsages)]);
});

afterAll(() => local.dispose());

it("マイグレーションを当てた D1 に、Drizzle で書いて読める", async () => {
  await db.insert(enikki).values(enikkiRow());
  expect(await db.select().from(enikki)).toEqual([enikkiRow({ stamp: null, comment: null })]);
});

it("日時は UTC の Unix 時刻のミリ秒で入る", async () => {
  await db.insert(apiKeys).values(apiKey());
  const row = await local.d1.prepare("SELECT created_at FROM api_keys").first();
  expect(row).toEqual({ created_at: now.getTime() });
});

describe("api_keys", () => {
  it("利用者ごとに1つしか入らない", async () => {
    await db.insert(apiKeys).values(apiKey());
    await expect(db.insert(apiKeys).values(apiKey({ keyHash: "hash-b" }))).rejects.toMatchObject(
      rejectedBy("UNIQUE constraint failed: api_keys.user_id"),
    );
  });

  it("同じハッシュは2人に入らない", async () => {
    await db.insert(apiKeys).values(apiKey());
    await expect(db.insert(apiKeys).values(apiKey({ userId: "user-b" }))).rejects.toMatchObject(
      rejectedBy("UNIQUE constraint failed: api_keys.key_hash"),
    );
  });
});

describe("enikki", () => {
  it("利用者と AI の種類ごとに1日1件しか入らない", async () => {
    await db.insert(enikki).values(enikkiRow());
    await expect(db.insert(enikki).values(enikkiRow())).rejects.toMatchObject(
      rejectedBy("UNIQUE constraint failed: enikki.user_id, enikki.ai_type, enikki.enikki_date"),
    );
  });

  it("AI の種類、日付、利用者のどれかが違えば入る", async () => {
    await db
      .insert(enikki)
      .values([
        enikkiRow(),
        enikkiRow({ aiType: "codex" }),
        enikkiRow({ enikkiDate: "2026-11-08" }),
        enikkiRow({ userId: "user-b" }),
      ]);
    expect(await db.$count(enikki)).toBe(4);
  });

  it.each(["smile", "neutral", "disappointed"])("ハンコの %s が入る", async (stamp) => {
    await db.insert(enikki).values(enikkiRow({ stamp, comment: "一言" }));
    expect(await db.$count(enikki)).toBe(1);
  });

  it("3種類にないハンコは入らない", async () => {
    await expect(db.insert(enikki).values(enikkiRow({ stamp: "angry" }))).rejects.toMatchObject(
      rejectedBy("CHECK constraint failed: enikki_stamp_check"),
    );
  });

  it("ハンコがないと一言は入らない", async () => {
    await expect(db.insert(enikki).values(enikkiRow({ comment: "一言" }))).rejects.toMatchObject(
      rejectedBy("CHECK constraint failed: enikki_comment_check"),
    );
  });
});

describe("token_usages", () => {
  it("利用者、AI の種類、日付ごとに1件しか入らない", async () => {
    await db.insert(tokenUsages).values(tokenUsage());
    await expect(db.insert(tokenUsages).values(tokenUsage())).rejects.toMatchObject(
      rejectedBy(
        "UNIQUE constraint failed: token_usages.user_id, token_usages.ai_type, token_usages.usage_date",
      ),
    );
  });

  it("4つの数は0でも入る", async () => {
    await db.insert(tokenUsages).values(
      tokenUsage({
        inputTokens: 0,
        cacheWriteTokens: 0,
        cacheReadTokens: 0,
        outputTokens: 0,
      }),
    );
    expect(await db.$count(tokenUsages)).toBe(1);
  });

  it.each([
    ["inputTokens", "token_usages_input_tokens_check"],
    ["cacheWriteTokens", "token_usages_cache_write_tokens_check"],
    ["cacheReadTokens", "token_usages_cache_read_tokens_check"],
    ["outputTokens", "token_usages_output_tokens_check"],
  ])("%s に負の数や小数は入らない", async (column, constraint) => {
    for (const value of [-1, 1.5]) {
      await expect(
        db.insert(tokenUsages).values(tokenUsage({ [column]: value })),
      ).rejects.toMatchObject(rejectedBy(`CHECK constraint failed: ${constraint}`));
    }
  });
});

describe("利用者", () => {
  it.each([
    ["api_keys", () => db.insert(apiKeys).values(apiKey({ userId: "nobody" }))],
    ["enikki", () => db.insert(enikki).values(enikkiRow({ userId: "nobody" }))],
    ["token_usages", () => db.insert(tokenUsages).values(tokenUsage({ userId: "nobody" }))],
  ])("いない利用者の行は %s に入らない", async (_table, insert) => {
    await expect(insert()).rejects.toMatchObject(rejectedBy("FOREIGN KEY constraint failed"));
  });

  it("絵日記が残っている利用者は消せない", async () => {
    await db.insert(enikki).values(enikkiRow());
    await expect(local.d1.prepare("DELETE FROM user WHERE id = 'user-a'").run()).rejects.toThrow(
      "FOREIGN KEY constraint failed",
    );
  });
});
