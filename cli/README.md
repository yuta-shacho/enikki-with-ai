# enikki-cli

AI が、絵日記と消費トークン量を [AI が書く絵日記のアプリ](https://github.com/yuta-shacho/enikki-with-ai) に送るための CLI。コマンド名は `enikki`。

中身はまだひな形で、`enikki` コマンドは動かない。npm にも出していない。

## コマンド

これから作るコマンドは次の3つ。

| コマンド               | 打つ人 | すること                               |
| ---------------------- | ------ | -------------------------------------- |
| `enikki login`         | 利用者 | API キーを設定する                     |
| `enikki submit`        | AI     | 絵日記と消費トークン量を送る           |
| `enikki install-skill` | 利用者 | AI に提出の手順を教える skill を入れる |

macOS と Linux の、Node.js 24 以上で動くようにする。詳しい仕様は [CLI の設計](https://github.com/yuta-shacho/enikki-with-ai/blob/main/docs/cli-design.md) に書いてある。

## 開発

先に、リポジトリの [README](https://github.com/yuta-shacho/enikki-with-ai#開発の始め方) の手順で道具と依存を入れる。次のコマンドは `cli/` で打つ。

| すること                               | コマンド          |
| -------------------------------------- | ----------------- |
| ビルドする。結果は `dist/` に入る      | `vp pack`         |
| 変更を見張って、そのたびにビルドし直す | `vp pack --watch` |
| テスト                                 | `vp test run`     |

整形、lint、型チェックは、リポジトリのルートで `vp check --deny-warnings` を打つと `cli/` も入る。

## リリース

`package.json` の `version` を上げた PR が `main` に入ると、GitHub Actions が npm に公開する。最初の1回は手元から公開する。手順は [CI と CD](https://github.com/yuta-shacho/enikki-with-ai/blob/main/docs/ci-cd.md) の5章に書いてある。
