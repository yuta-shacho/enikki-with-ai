# 開発環境と起動手順

手元でこのアプリを動かすための手順をまとめる。1章から5章は作業の手順で、6章から先は決めた理由と残っている確認事項だ。全体の構成は [システム構成](architecture.md) に書いてある。

2章のうち、mise を入れて道具と依存を入れ、起動するところまでは、2026-12-29 に WSL の空のホームディレクトリで実際に動かして確かめた。macOS でも同じ日に、道具と依存を入れて起動するところを確かめた。それ以外は void 1.9.1 と Vite+ 1.6.0 の文書を読んで書いた。

## 1. 使うもの

| 道具          | バージョン | 書いてある場所                              |
| ------------- | ---------- | ------------------------------------------- |
| Node.js       | 26.13.1    | `.node-version`                             |
| pnpm          | 12.21.0    | ルートの `package.json` の `packageManager` |
| Vite+（`vp`） | 1.8.0      | `pnpm-workspace.yaml` の `catalog`          |
| void          | 1.9.1      | `web/package.json`                          |

自分で入れるのは [mise](https://mise.jdx.dev/) だけでよい。mise は道具のバージョンをプロジェクトごとにそろえるツールで、ルートの `mise.toml` に設定がある。Node.js と pnpm は、mise が上のファイルを読んで入れる。Vite+ は、ほかの依存と一緒に pnpm が入れる。

## 2. はじめてのセットアップ

クローンした直後のマシンで行う。

1. mise を入れて、シェルで有効にする。入れたら、新しいターミナルを開く。bash なら、2行目の `zsh` と `.zshrc` を `bash` と `.bashrc` に変える。

   ```sh
   curl -fsSL https://mise.run | sh
   echo 'eval "$(~/.local/bin/mise activate zsh)"' >> ~/.zshrc
   ```

2. リポジトリのルートで、道具と依存を入れる。

   ```sh
   mise install
   pnpm install
   ```

3. `web/.env` を作り、手元用の OAuth アプリの値を書く（3章）。

4. `web/` で値が足りているかを確かめ、起動する。表は、起動のときに自動で作られる。

   ```sh
   cd web
   vpx void env check
   vp dev
   ```

`http://localhost:5173` を開いて画面が出れば、セットアップは終わりだ。

### うまくいかないとき

| 起きること                                                                    | 原因と直し方                                                                                                              |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `mise.toml is not trusted` と出る                                             | クローンしたあと、初めてフォルダに入ると出る。`mise install` を打てば、次からは出ない                                     |
| `vp` が見つからない                                                           | mise を有効にする前から開いていたターミナルを使っているか、`pnpm install` をまだ打っていない                              |
| `Node.js 24.22+ or 26.12+ is required` と出る                                 | nvm などが入れた古い Node.js が使われている。新しいターミナルを開く。直らなければ、コマンドの前に `mise exec --` を付ける |
| ポートが使われていて起動しない                                                | ポートは 5173 に固定してある。5173 を使っているほかのプロセスを止める                                                     |
| `AUTH_GITHUB_CLIENT_ID is required but missing` と出て、どの画面も 500 になる | `web/.env` がないか、3章の値が足りない。ログインしないなら、仮の値（`dummy` など）でも画面は開く                          |

### Docker で動かす

コードを変えずに Web を動かすだけなら、mise を入れずに Docker だけで起動できる。リポジトリのルートで打つ。

```sh
docker compose up --build
```

`http://localhost:5173` を開いて画面が出れば成功だ。止めるときは `Ctrl+C` を押す。

- 動くのは、本番用にビルドした Web だ。コードを変えても、ビルドし直すまで画面は変わらない。開発には `vp dev` を使う
- `vp dev` と同じ 5173 番のポートを使うので、同時には動かせない
- データは Docker の volume（コンテナを消しても残る保存場所）に入り、`vp dev` のデータとは別になる。消すときは `docker compose down --volumes` を打つ
- ログインするときは、起動する前に `web/.env` に値を書く（3章）。なければ仮の値で動き、画面は開くがログインはできない
- CLI と skill はコンテナに入れない。AI が手元で `enikki` を実行し、`enikki` が手元の Claude Code と Codex の記録を読むためだ
- データベースのコンテナは要らない。D1 と R2 は、void が同じコンテナの中で手元用に用意する

## 3. 環境変数

手元の値は `web/.env` に書く。このファイルはコミットしない。

| 名前                                                 | 中身                   | 手元       | 本番                                                   |
| ---------------------------------------------------- | ---------------------- | ---------- | ------------------------------------------------------ |
| `AUTH_GITHUB_CLIENT_ID`、`AUTH_GITHUB_CLIENT_SECRET` | GitHub が発行する      | `web/.env` | `void secret put`                                      |
| `AUTH_GOOGLE_CLIENT_ID`、`AUTH_GOOGLE_CLIENT_SECRET` | Google が発行する      | `web/.env` | `void secret put`                                      |
| `BETTER_AUTH_SECRET`                                 | セッションの署名に使う | 要らない   | void が最初のデプロイで作る                            |
| `CLOUDFLARE_API_TOKEN`                               | デプロイに使う         | 要らない   | GitHub Actions の secret（[CI と CD](ci-cd.md) の5章） |

- void が読むのは `web/.env` だけで、`.env.local` や `.env.example` は読まない
- `BETTER_AUTH_SECRET` は、`vp dev` では void が仮の値を使うので書かなくてよい。Docker で使う `vp preview` では、値がないとどの画面も 500 になる。そのため、コンテナが最初に起動するときに作る
- ログインの4つの値は、1つでもないとどの画面も 500 になる
- 要る値の名前と型は `web/env.ts` に書いてコミットする。`void secret put` は `web/env.ts` に書いた名前しか受け付けない
- `web/env.ts` で必須にした値が本番にないと、デプロイは止まる。値を足すときは、main に入れる前に、そのブランチの `web/` で `vpx void secret put <名前>` を打つ
- `vpx void secret put` が `Not logged in` で止まったら、案内に出る `void account login` ではなく `vpx void connect --platform cloudflare` を打つ。デプロイ先を書いた `web/.void/project.json` は git に入らないので、クローンした直後のフォルダや新しいワークツリーにはない

### OAuth アプリ

GitHub と Google のそれぞれに手元用と本番用を作る。合わせて4つになる。

- GitHub は、[Developer settings](https://github.com/settings/developers) の **OAuth Apps** で作る
- Google は、[Google Auth Platform](https://console.cloud.google.com/auth/clients) の **Clients** で、種類を **Web application** にして作る。シークレットは作った直後にしか見られない。**Audience** は **External** にし、本番に出すときに **Publish app** を押す

送り返し先の URL には次の値を登録する。Better Auth が、開いているサイトの URL から作る。

|        | 手元                                             | 本番                                                  |
| ------ | ------------------------------------------------ | ----------------------------------------------------- |
| GitHub | `http://localhost:5173/api/auth/callback/github` | `https://enikki.shatchi.dev/api/auth/callback/github` |
| Google | `http://localhost:5173/api/auth/callback/google` | `https://enikki.shatchi.dev/api/auth/callback/google` |

## 4. ふだん使うコマンド

| すること                                  | コマンド                          | 打つ場所 |
| ----------------------------------------- | --------------------------------- | -------- |
| 開発用のサーバーを起動する                | `vp dev`                          | `web/`   |
| フォーマット、lint、型チェック            | `vp check --deny-warnings`        | ルート   |
| フォーマットし、lint の安全な修正をかける | `vp check --fix`                  | ルート   |
| テスト                                    | `vp test`                         | `web/`   |
| E2E のテスト                              | `vp run e2e`                      | `web/`   |
| E2E のブラウザを入れる（最初に1回）       | `vpx playwright install chromium` | `web/`   |
| ビルド                                    | `vp build`                        | `web/`   |
| void のコマンドを使う                     | `vpx void …`                      | `web/`   |
| 依存を入れ直す                            | `vp install`                      | ルート   |

PR の前に手元で回す検証と CI が回す検証は、同じコマンドにする。手元で通ったものが CI で落ちることを減らすためだ。lint とフォーマットの中身は [Lint と整形](lint-and-format.md) に書いた。テストの中身は [テスト](testing.md) に書いた。CI の組み方は [CI と CD](ci-cd.md) に書いた。

## 5. 手元で通しで確かめる

変更は本番にだけデプロイするので、出す前に手元で次の順に確かめる。

1. `vp dev` でサーバーを起動する
2. 手元用の OAuth アプリでログインする
3. `/api-key` の画面で API キーを作る
4. 手元でビルドした `enikki` で提出する
5. ホームと絵日記の画面で確かめる

4では、`enikki login` と `enikki submit` に次の2つの環境変数を付ける。

| 環境変数          | 値                      | 付けないと起きること                                                           |
| ----------------- | ----------------------- | ------------------------------------------------------------------------------ |
| `ENIKKI_API_URL`  | `http://localhost:5173` | CLI が本番へ送る。手元のサーバーには何も届かない                               |
| `XDG_CONFIG_HOME` | `cli/.dev-config/`      | `enikki login` が `~/.config/enikki/config.json` の本番の API キーを上書きする |

- 2つの環境変数はシェルの設定ファイルに書かず、コマンドの前にその都度付ける。設定ファイルに書くと、ふだんの提出まで手元のサーバーへ送られる
- 付け忘れないように、2つを付けて手元の `enikki` を呼ぶスクリプトを `cli/package.json` に1つ置く

### 過去の日付の絵日記

CLI から出せるのは今日の絵日記だけだ。絵日記の日付はサーバーが決めるためで、この決まりは開発のためにも緩めない。

過去の日付の絵日記は、開発専用の画面のボタンで入れる。ボタンを押すと、ログインしている利用者に過去2週間分の絵日記と消費トークン量が入る。ハンコを押した日、押していない日、絵日記のない日を混ぜる。絵は、リポジトリに置いた同じ1枚をどの日にも使う。

void は名前が `.dev.ts` や `.dev.tsx` で終わる画面とルートを本番のビルドに入れないので、この画面は本番には出ない。

## 6. 決めたことと理由

| 決めたこと                                                                     | 理由                                                                                                                                                                                                                                                                                                                                                     |
| ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 道具は mise で入れる                                                           | クローンしたあと `mise install` と `pnpm install` を打つだけで、Node.js、pnpm、Vite+ がそろう。Vite+ は更新が多いので mise には書かず、バージョンを書く場所を `catalog` の1つだけにする。Vite+ の公式のインストーラーも Node.js を管理するので、どちらの Node.js が使われるかがわかりにくくなる。手元では mise だけを使う。CI は setup-vp のまま変えない |
| Docker では、開発用のサーバーではなく本番用のビルドを `vp preview` で動かす    | 本番の Workers と同じ workerd（Workers を動かすプログラム）の上で、本番に出すものと同じビルドを試せる                                                                                                                                                                                                                                                    |
| 本番用の Docker イメージは作らない                                             | 本番は Cloudflare Workers で、このアプリを Docker イメージでは動かさない。void には Node.js で動かすビルドもあるが、D1 と R2 が使えない                                                                                                                                                                                                                  |
| Docker の土台に mise のイメージを使う                                          | Node.js と pnpm のバージョンを、手元と同じ `.node-version` と `package.json` から読める。Dockerfile に同じバージョンを書かずに済む                                                                                                                                                                                                                       |
| 開発の Node.js は最新の LTS の 26 にする                                       | サポートが 2029年4月30日まで続く。void 1.9.1 は、24.22 以上の 24 か 26.12 以上でしか動かない                                                                                                                                                                                                                                                             |
| Node.js と pnpm のバージョンは `26.13.1` のように最後の桁まで書く              | `26` と書くと、CI は新しいバージョンが出た日からそのバージョンで動き、手元は入れたときのまま残る。コードを変えていないのに CI だけが落ち、原因に気づきにくい                                                                                                                                                                                             |
| CLI が動く Node.js は 24 以上にする                                            | 22 のサポートが 2027年4月30日に終わる。24 は 2028年4月30日まで続く                                                                                                                                                                                                                                                                                       |
| `cli/` の `@types/node` を 24 のものにする                                     | 開発は 26 でするので、24 にない関数を書いても手元では動く。型チェックで、書いた時点で気づけるようにする                                                                                                                                                                                                                                                  |
| CI で CLI のテストを Node.js 24 でも動かす                                     | 同じ関数の動きが 24 と 26 で違うことは、型チェックでは気づけない                                                                                                                                                                                                                                                                                         |
| void は `^` を付けずに書き、Vite+ は `pnpm-workspace.yaml` の `catalog` に書く | void は本番の動きを左右するので固定する。Vite+ は、`vp migrate` で上げたときに書かれる形に合わせる                                                                                                                                                                                                                                                       |
| OAuth アプリを手元用と本番用に分ける                                           | 手元の `web/.env` の値が漏れても本番のログインに関わらない                                                                                                                                                                                                                                                                                               |
| ポートを 5173 に固定する                                                       | OAuth の送り返し先と `ENIKKI_API_URL` が 5173 を前提にしている                                                                                                                                                                                                                                                                                           |
| 過去の日付のデータは開発専用の画面から入れる                                   | `void db seed` は手元の D1 を空にするので、ログインで作った利用者と API キーが消える。SQL を流す方法では R2 に絵を置けない。本番を写す方法は、公開の前には使えない                                                                                                                                                                                       |
| `web/void.lock.json` は、最初のデプロイのあとにコミットする                    | CI のデプロイが手元と同じ設定を使うためだ。Cloudflare のアカウント ID が公開されるが、ID だけでは操作できない（[CI と CD](ci-cd.md) の5章）。それまでは git に入れない                                                                                                                                                                                   |
| void の AI 向けの skill を pnpm で許可する                                     | `pnpm-workspace.yaml` の `permissions` に書いてある。依存を入れると、pnpm が `.claude/skills/` にリンクを作る                                                                                                                                                                                                                                            |

Node.js、pnpm、Vite+ を上げるときは、void と同じく1つの PR で上げ、5章の手順を通してからデプロイする（[システム構成](architecture.md) の6章）。

Vite+ はルートで次のコマンドを打って上げる。`1.8.0` は、上げる先のバージョンに置き換える。`vite-plus` のバージョンと、`vite` の別名の先のバージョンを、migrate がまとめて書き換える。`--no-hooks` などを付けないと、git のフック、AI 向けの指示のファイル、エディタの設定まで作られる。

```sh
pnpm dlx --package=vite-plus@1.8.0 vp migrate --no-interactive --no-hooks --no-agent --no-editor
```

## 7. git に入れないもの

| ファイル                                      | 中身                                                                  |
| --------------------------------------------- | --------------------------------------------------------------------- |
| `web/.env`                                    | 手元用の OAuth アプリの値                                             |
| `web/.void/`                                  | void が作る型と、手元の D1 と R2 のデータ。消すと手元のデータも消える |
| `cli/.dev-config/`                            | 手元のサーバー用の API キー                                           |
| `web/test-results/`、`web/playwright-report/` | Playwright Test の結果                                                |
| `node_modules/`                               | 依存の実体                                                            |
| `.claude/skills/` のリンク                    | void の skill。pnpm が作り直す                                        |

## 8. ほかの Issue に渡すこと

CI の設計（#13）は [CI と CD](ci-cd.md) に書いた。残りは次の Issue で扱う。

- ビルドした結果に、5章の開発専用の画面が入っていないことを確かめる。その画面を作る Issue で、CI の `build` のジョブに足す

## 9. まだ確かめていないこと

- 開発専用の画面と、対になる `.server.ts` の名前の付け方
- 別のマシンで依存を入れたときに、pnpm が `.claude/skills/` に void の skill のリンクを作るか

## 10. 今回はやらないこと

- 本番の D1 と R2 を手元から読むこと、本番のデータを手元に写すこと
- Docker や devcontainer の中で開発すること。Docker は、動かして試すためだけに使う
- Windows で開発すること
- Lint、フォーマット、テストの中身と、CI の組み方（#13、#14、#18）
