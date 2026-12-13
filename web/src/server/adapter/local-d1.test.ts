// shortcut: void init の見本の messages の表で確かめている。DB の設計の表に置き換えたら書き換える
import { messages } from "@schema";
import { afterAll, beforeAll, expect, it } from "vite-plus/test";
import { createDb } from "void/db";

import { startLocalD1 } from "./local-d1";

let local: Awaited<ReturnType<typeof startLocalD1>>;

beforeAll(async () => {
  local = await startLocalD1();
});

afterAll(() => local.dispose());

it("マイグレーションを当てた D1 に、Drizzle で書いて読める", async () => {
  const db = createDb(local.d1);
  await db.insert(messages).values({ text: "はじめての絵日記" });
  const rows = await db.select().from(messages);
  expect(rows.map((row) => row.text)).toEqual(["はじめての絵日記"]);
});

it("表の制約が効く", async () => {
  await expect(
    local.d1.prepare("INSERT INTO messages (text) VALUES (NULL)").run(),
  ).rejects.toThrow();
});
