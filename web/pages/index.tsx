import { Link } from "@void/react";

import type { Props } from "./index.server";

// shortcut: 仮の画面。ログインとホームを作ったら、転送だけをする入口に置き換える（docs/screen-design.md の1章）
export default function IndexPage({ userName }: Props) {
  return (
    <main>
      <h1>AI が書く絵日記</h1>
      <p>いま作っているところです。</p>
      {userName === null ? (
        <Link href="/login">ログイン</Link>
      ) : (
        <p>{userName} さんでログインしています。</p>
      )}
    </main>
  );
}
