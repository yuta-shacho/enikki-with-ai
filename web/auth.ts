import { defineAuth } from "void/auth";

// shortcut: Better Auth の表だけを先に作るために置いた。ログインの方法はまだ1つもない。
// ログインを作るときに、void.config.ts の auth.providers に github と google を書く。
// いま書くと、AUTH_GITHUB_CLIENT_ID などがない本番で、どの画面も 500 になる
export default defineAuth(({ defaults }) => ({
  ...defaults,
  // void は何も書かないとメールとパスワードの登録を有効にするので、止める
  emailAndPassword: { enabled: false },
}));
