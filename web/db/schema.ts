// 表の設計と、制約を付けた理由は docs/db-design.md に書いた
import { sql } from "void/db";
import type { AnyColumn } from "void/db";
import { check, integer, primaryKey, sqliteTable, text } from "void/schema-d1";

// Better Auth の表は void が web/void.config.ts の auth から作る（vp install か void prepare で書き出される）
import { userTable } from "../.void/better-auth-schema";

export const apiKeys = sqliteTable("api_keys", {
  userId: text("user_id")
    .primaryKey()
    .references(() => userTable.id),
  keyHash: text("key_hash").notNull().unique(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
});

export const enikki = sqliteTable(
  "enikki",
  {
    userId: text("user_id")
      .notNull()
      .references(() => userTable.id),
    aiType: text("ai_type").notNull(),
    enikkiDate: text("enikki_date").notNull(),
    body: text("body").notNull(),
    imageKey: text("image_key").notNull(),
    // NULL なら、まだハンコを押していない
    stamp: text("stamp"),
    comment: text("comment"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.aiType, table.enikkiDate] }),
    check("enikki_stamp_check", sql`${table.stamp} IN ('smile', 'neutral', 'disappointed')`),
    check("enikki_comment_check", sql`${table.comment} IS NULL OR ${table.stamp} IS NOT NULL`),
  ],
);

// INTEGER の列にも小数や文字列が入るので、型も確かめる
const isTokenCount = (column: AnyColumn) => sql`typeof(${column}) = 'integer' AND ${column} >= 0`;

export const tokenUsages = sqliteTable(
  "token_usages",
  {
    userId: text("user_id")
      .notNull()
      .references(() => userTable.id),
    aiType: text("ai_type").notNull(),
    usageDate: text("usage_date").notNull(),
    inputTokens: integer("input_tokens").notNull(),
    cacheWriteTokens: integer("cache_write_tokens").notNull(),
    cacheReadTokens: integer("cache_read_tokens").notNull(),
    outputTokens: integer("output_tokens").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.aiType, table.usageDate] }),
    check("token_usages_input_tokens_check", isTokenCount(table.inputTokens)),
    check("token_usages_cache_write_tokens_check", isTokenCount(table.cacheWriteTokens)),
    check("token_usages_cache_read_tokens_check", isTokenCount(table.cacheReadTokens)),
    check("token_usages_output_tokens_check", isTokenCount(table.outputTokens)),
  ],
);
