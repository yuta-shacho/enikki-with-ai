import { apiKeys } from "@schema";
import { db, eq } from "void/db";
import { z } from "zod";

import type { ApiKeyCreatedAtResolver, ApiKeyStore } from "../domain/api-key";

type Db = typeof db;

export const createApiKeyStore = (d1: Db): ApiKeyStore => ({
  save: async ({ userId, keyHash, createdAt }) => {
    await d1
      .insert(apiKeys)
      .values({ userId, keyHash, createdAt })
      .onConflictDoUpdate({ target: apiKeys.userId, set: { keyHash, createdAt } });
  },
});

export const createApiKeyCreatedAtResolver = (d1: Db): ApiKeyCreatedAtResolver => ({
  findCreatedAt: async (userId) => {
    const row = await d1
      .select({ createdAt: apiKeys.createdAt })
      .from(apiKeys)
      .where(eq(apiKeys.userId, userId))
      .get();
    return z.date().optional().parse(row?.createdAt);
  },
});

// 画面と API は void/db を import できないので、本番の D1 を渡したものをここで作る
export const apiKeyStore = createApiKeyStore(db);
export const apiKeyCreatedAtResolver = createApiKeyCreatedAtResolver(db);
