# enikki-with-ai

AI が書く絵日記の Web アプリ。Claude Code や Codex が、利用者と過ごした1日を絵と文章の絵日記にして、CLI から提出する。利用者は Web の画面で絵日記を読み、その日の評価としてハンコを押す。

毎日一緒に作業している AI から見た1日を、子どもの頃の絵日記のような楽しい形で残すために作っている。

## いまの状態

要件定義と設計が終わり、実装はこれから始める。`web/` と `cli/` の中身はまだひな形で、ログインも絵日記の提出も動かない。

本番の <https://enikki.shatchi.dev> で開くのも、このひな形の画面だ。

## リポジトリの構成

| 場所                 | 中身                                                             |
| -------------------- | ---------------------------------------------------------------- |
| `web/`               | Web のアプリ。画面、API、DB の表とマイグレーション、E2E のテスト |
| `cli/`               | AI が絵日記を提出するための CLI。`enikki-cli` として npm で配る  |
| `docs/`              | 要件と設計の文書、図                                             |
| `script/`            | このリポジトリだけの lint のルール                               |
| `.github/workflows/` | 検証、デプロイ、npm への公開                                     |

## 使っている技術

| 分類 | 使うもの                                                                                       |
| ---- | ---------------------------------------------------------------------------------------------- |
| 言語 | TypeScript                                                                                     |
| Web  | void（Cloudflare Workers で動くフレームワーク）、React、Hono                                   |
| 保存 | Cloudflare D1（データベース）、Cloudflare R2（絵のファイル）                                   |
| CLI  | Node.js                                                                                        |
| 開発 | mise（道具のバージョン管理）、Vite+（ビルド、テスト、lint をまとめたツール）、pnpm、Playwright |

選んだ理由と全体の構成図は [システム構成](docs/architecture.md) に書いてある。

## Docker で動かす

Web の画面を見るだけなら、Docker だけでよい。

```sh
git clone https://github.com/yuta-shacho/enikki-with-ai.git
cd enikki-with-ai
docker compose up --build
```

<http://localhost:5173> を開いて画面が出れば成功。本番用にビルドした Web が動くので、コードを変えながら開発するときは次の手順を使う。データの消し方などは [開発環境と起動手順](docs/dev-environment.md) の2章にある。

Docker で動くのは Web だけで、絵日記を提出する CLI と skill は入っていない。CLI は AI が自分のコマンドとして実行し、手元の Claude Code と Codex の記録を読むので、コンテナの外に入れる。CLI と skill はまだ実装していないため、いまは提出まで試せない。

## 開発の始め方

macOS か Linux（WSL を含む）で動かす。自分で入れるのは、道具のバージョンをそろえる [mise](https://mise.jdx.dev/) だけでよい。Node.js 26 と pnpm 12 は mise が、Vite+（`vp`）は pnpm が、このリポジトリで決めたバージョンを入れる。

1. mise を入れて、シェルで有効にする。入れたら、新しいターミナルを開く。bash なら、2行目の `zsh` と `.zshrc` を `bash` と `.bashrc` に変える。

   ```sh
   curl -fsSL https://mise.run | sh
   echo 'eval "$(~/.local/bin/mise activate zsh)"' >> ~/.zshrc
   ```

2. クローンして、道具と依存を入れる。

   ```sh
   git clone https://github.com/yuta-shacho/enikki-with-ai.git
   cd enikki-with-ai
   mise install
   pnpm install
   ```

3. 開発用のサーバーを起動する。手元のデータベースと表は、起動のときに自動で作られる。

   ```sh
   cd web
   vp dev
   ```

<http://localhost:5173> を開いて画面が出れば終わり。うまくいかないときは [開発環境と起動手順](docs/dev-environment.md) の2章を見る。

### 設定

いまのひな形は、何も設定しなくても動く。ログインを実装したあとは、GitHub と Google の OAuth アプリの値を `web/.env` に書く。変数の名前と、手元と本番での置き場所は [開発環境と起動手順](docs/dev-environment.md) の3章にある。

### よく使うコマンド

| すること                        | コマンド                                | 打つ場所               |
| ------------------------------- | --------------------------------------- | ---------------------- |
| 整形、lint、型チェック          | `vp check --deny-warnings`              | ルート                 |
| 整形し、lint の安全な修正をする | `vp check --fix`                        | ルート                 |
| 単体テスト                      | `vp test run`                           | ルート、`web/`、`cli/` |
| API のテスト                    | `vp exec playwright test --project=api` | `web/`                 |
| Web のビルド                    | `vp build`                              | `web/`                 |
| CLI のビルド                    | `vp pack`                               | `cli/`                 |

## リリース

`main` に入ると、GitHub Actions が検証を通してから次の2つを行う。手順と権限は [CI と CD](docs/ci-cd.md) の5章に書いてある。

- Web は、毎回 Cloudflare Workers にデプロイする
- CLI は、`cli/package.json` の `version` が npm にまだないときだけ公開する。最初の1回は手元から公開する。まだ npm には出していない

## 文書

| 文書                                          | 書いてあること                               |
| --------------------------------------------- | -------------------------------------------- |
| [ドメイン](docs/domain-model.md)              | 用語、ビジネスルール、ドメインモデル図       |
| [ユースケース](docs/use-cases.md)             | 利用者と AI がすること、今回はやらないこと   |
| [画面の設計](docs/screen-design.md)           | 画面の URL、遷移、状態                       |
| [システム構成](docs/architecture.md)          | 使う技術と理由、部品の責務、コードの置き場所 |
| [API の設計](docs/api-design.md)              | CLI が呼ぶ API と、絵を返すルートの仕様      |
| [CLI の設計](docs/cli-design.md)              | `enikki` コマンドの仕様                      |
| [DB の設計](docs/db-design.md)                | D1 の表と、R2 の絵の置き方                   |
| [開発環境と起動手順](docs/dev-environment.md) | セットアップ、環境変数、困ったときの直し方   |
| [Lint と整形](docs/lint-and-format.md)        | コードの検査と整形のルール                   |
| [テスト](docs/testing.md)                     | テストの動かし方と書き方                     |
| [CI と CD](docs/ci-cd.md)                     | CI で回す検証、デプロイ、npm への公開        |
