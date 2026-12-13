// テストで使う手元の D1。Miniflare で立てて db/migrations を当てる（docs/testing.md）
import { Miniflare, convertV4MiniflareOptions } from "miniflare";

// web の型には Node.js が入っていないので、node:fs ではなく Vite で SQL を読む
const migrations = import.meta.glob<string>("../../../db/migrations/*.sql", {
  query: "?raw",
  import: "default",
  eager: true,
});

export async function startLocalD1() {
  // Miniflare 5 は設定の形が変わったので、void と同じ変換を通す
  const mf = new Miniflare(
    convertV4MiniflareOptions({ modules: true, script: "export default {}", d1Databases: ["DB"] }),
  );
  const d1 = await mf.getD1Database("DB");
  // ファイル名の先頭が日時なので、名前の順に当てる
  const statements = Object.entries(migrations)
    .sort(([a], [b]) => a.localeCompare(b))
    .flatMap(([, sql]) => sql.split("--> statement-breakpoint"))
    .filter((statement) => statement.trim() !== "");
  if (statements.length > 0) {
    await d1.batch(statements.map((statement) => d1.prepare(statement)));
  }
  return { d1, dispose: () => mf.dispose() };
}
