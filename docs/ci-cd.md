# CI と CD

PR と main で回す検証（CI）と、デプロイと npm への公開（CD）の決めごとをまとめる。決めた経緯は #13 にある。CI と CD のジョブはどちらも `.github/workflows/ci.yml` に置いた。

## 1. CI で回すもの

| ジョブ       | 中身                                         | 理由                                                                                                            |
| ------------ | -------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `check`      | ルートで `vp check --deny-warnings`          | 整形、lint、型チェックをまとめて見る。`cli/` と `script/` も入る                                                |
| `test`       | ルート、`web/`、`cli/` で `vp test run`      | `script/` の lint のルール、Web と CLI のコードの誤りに気づける                                                 |
| `api`        | `web/` で `vp exec e2e run e2e/api`          | API を本物のサーバーで確かめる。いまの設定では API だけでもブラウザを起動するので、最初に Chromium を取ってくる |
| `build`      | `web/` で `vp build`、`cli/` で `vp pack`    | ビルドが壊れていても、main に入ってデプロイするまで気づけないのを防ぐ                                           |
| `cli-node24` | `cli/` の `vp test run` を Node.js 24 で回す | 同じ関数の動きが 24 と 26 で違うことは、型チェックでは気づけない                                                |
| `all-green`  | ほかのジョブの結果を集める                   | ruleset で必須にするのはこのジョブだけにする（4章）                                                             |

- E2E は API のテスト（`web/e2e/api/`）と画面のテスト（`web/e2e/pages/`）に分けた。CI では API のテストだけを回し、画面のテストは手元で回す。画面のテストにはログインが要り、CI ではログインした状態を作らないためだ（[テスト](testing.md) の5章）
- AI に操作させるテスト（`web/e2e/agent/`）も手元だけで回す。手元の Claude Code のログインで動くためだ
- API キーを付けて 200 が返るかのテストを書くときは、環境変数 `E2E_API_KEY` がなければ飛ばす形にする。CI にはキーを置かないので飛ぶ
- 開発専用の画面を作る Issue で、ビルドした結果にその画面が入っていないことを確かめるステップを、`build` のジョブに足す

## 2. 動かすとき

- PR と、main への push で動かす
- ドキュメントだけを変えたときは、`check` だけを回す。ドキュメントとみなすのは `docs/`（図の SVG も入る）、`.md`、`.claude/skills/` だ
- `cli-node24` は、`cli/` か、共通のファイル（`pnpm-lock.yaml`、`pnpm-workspace.yaml`、ルートの `package.json`、ワークフロー）が変わったときだけ動かす
- 変わったファイルは最初の `changes` のジョブで dorny/paths-filter を使って調べ、ほかのジョブは `if` で飛ばす。飛ばしたジョブは成功として数えるので、`all-green` は落ちない
- PR に続けて push したら、前の実行を止める。main への push では走っている実行を止めない。ただし、待っている実行は、次の push が来ると GitHub が取り消す。PR は main に追いついた状態で CI を通すので（4章）、取り消されても確かめ漏れにはならない

## 3. 実行環境

- Node.js は `.node-version` のバージョンを使う。`cli-node24` だけは 24 の最新を使う
- Vite+ と Node.js は voidzero-dev/setup-vp で入れる。キャッシュは依存の `cache: true` だけを使う。Vite+ と Node.js 自体のキャッシュ（`cache-toolchain`）は、アプリが小さく効き目が薄いので使わない
- 依存は `vp install --frozen-lockfile` で入れ、ロックファイルと違うバージョンが入らないようにする
- ワークフローの権限は読み取りだけにする。書き込みが要る `publish-cli` にだけ、ジョブの中で `contents: write` と `id-token: write` を足す
- どのジョブも30分で打ち切る。PR の CI は GitHub の上で1分ほどで終わる
- 外部のアクションはタグではなくコミットの SHA で固定する。タグは付け替えられるためだ。SHA で固定すると新しいバージョンに上がらないので、Dependabot が毎週まとめて上げる（#48）
- Dependabot は、新しいバージョンが出てから7日たったものだけを上げる。出たばかりのリリースが乗っ取られていたときに、見つかるのを待つためだ。急ぎの修正は手で上げる。npm の依存は void と Vite+ のリリースが多いので、Dependabot に上げさせず、手で上げる
- `web/env.ts` で必須にした値は、`api` のジョブの `env:` に仮の値を書く。API のテストは `vp dev` を起動し、void は必須の値がないと 500 を返すためだ。CI ではログインしないので仮の値で足りる。ほかのジョブはサーバーを起動しないので、値が要らない
- `api` のジョブが落ちたら、`vp dev` の出力（`web/.e2e/logs/app.log`）を Actions のログに出す。e2e の結果には、500 が返ったことしか出ないためだ。リポジトリは public でログはだれでも読めるので、本物の secret を渡すようにするときは、出力に値が混ざらないかを確かめる

## 4. main の ruleset

- CI が通らない PR は、main にマージできないようにする。必須にするのは `all-green` だけにする。ジョブを足したら、`all-green` の `needs` にも足す。そうすれば、ジョブを足したり名前を変えたりしても、ruleset を直さずに済む
- `all-green` には `if: always()` を付ける。付けないと、前のジョブが落ちたときに `all-green` が飛ばされ、成功として数えられる
- main に入れるときは PR を必須にする。自分も例外にしない。急ぐときは ruleset を一時的に無効にする
- PR のブランチが main に追いついていなければ、マージできないようにする。main が進んだら、PR で **Update branch** を押し、CI を通し直してからマージする
- マージのやり方は merge だけにする

ruleset は GitHub の画面で設定する。この CI を main にマージしてから設定する。先に設定すると、`all-green` がまだないので、どの PR も結果を待ったまま止まる。

1. リポジトリの **Settings** から **Rulesets** を開き、**New ruleset** の **New branch ruleset** を選ぶ
2. 「Ruleset name」を `main` にし、「Enforcement status」を **Active** にする。「Bypass list」は空のままにする
3. 「Target branches」で **Add a target** を押し、**Include default branch** を選ぶ
4. 「Branch protections」で次を選び、**Create** を押す
   - **Restrict deletions** と **Block force pushes**（初めから選ばれている）
   - **Require a pull request before merging**。「Required approvals」は 0 にする。書ける人が1人なので、1以上にするとだれもマージできない。使ってよいマージのやり方は **Merge** だけにする
   - **Require status checks to pass before merging**。`all-green` を加え、**Require branches to be up to date before merging** にもチェックを入れる

画面の項目名は GitHub の文書で確かめた。実際の画面ではまだ確かめていない。

## 5. デプロイと公開

ブランチは main だけにし、dev のようなブランチは挟まない。1人で作り、main に入ったらすぐデプロイするので、間のブランチは手間だけが増える。

|                    | Web                             | CLI                                                              |
| ------------------ | ------------------------------- | ---------------------------------------------------------------- |
| 出すとき           | main に入るたび                 | `cli/package.json` の `version` を上げた PR が main に入ったとき |
| 出し方             | `void deploy`                   | npm に trusted publishing で公開する                             |
| タグとリリース     | 付けない                        | `enikki-cli@<バージョン>`                                        |
| 出したものの追い方 | GitHub の Deployments と commit | タグと GitHub のリリース                                         |

### Web

- デプロイのジョブは CI と同じワークフローに置き、`all-green` が成功したあと、main への push のときだけ動かす
- ジョブに `environment: production` を書き、デプロイの記録を GitHub の Deployments に残す。Web の利用者はバージョンを選べず、いつも最新を開くので、タグでバージョンを示す相手がいない。どれを出したかは commit で見分け、2回のデプロイの差分は2つの commit を比べて見る
- デプロイは途中で止めない（`cancel-in-progress: false`）。`void deploy` は D1 の migration も流し、止められると、動いている Cloudflare のコマンドを打ち切る。途中で止めると、migration の途中で止まるおそれがある
- `web/void.lock.json` はコミットする。void が決めた Cloudflare の設定の控えで、CI のデプロイも手元と同じ設定を使えるようにするためだ。Cloudflare のアカウント ID が公開されるが、ID だけでは操作できない。最初の1回は手元で `void deploy` し、D1 などの情報が入った lock をコミットしてから、CI でデプロイする。lock がまだないあいだは、CI はデプロイを飛ばす。最初のデプロイでは void がアカウントを選び、D1 などを用意して lock に書き足すが、CI で行うと書き足した lock が残らないためだ
- GitHub の secret に入れるのは `CLOUDFLARE_API_TOKEN` だけにする。environment `production` の secret に入れ、デプロイのジョブだけが読めるようにする。権限は void の文書とコードが求める次の3つにする
  - Account Settings: Read
  - Workers Scripts: Edit
  - D1: Edit（migration を流し、その前に戻せる時点を記録する）

### migration の書き方

void は Worker を上げる前に migration を流すので、少しの間、新しい表の上で古いコードが動く。Worker を前のバージョンに戻しても、データの変更は戻らない。そのため、migration は古いコードでも動く形で書く。

| したいこと       | 1回目のデプロイ                | 2回目のデプロイ |
| ---------------- | ------------------------------ | --------------- |
| 列の名前を変える | 新しい列を足し、両方に書く     | 古い列を消す    |
| 列を消す         | コードがその列を使うのをやめる | 列を消す        |

### D1 の控え

本番の D1 の控えは D1 の Time Travel に任せ、CI では書き出さない。Time Travel はいつも動いていて、無料のプランで7日、Workers Paid で30日前までの好きな1分に戻せる。戻すときは `void db restore` を使う。書き出したファイルを Actions の artifact に置くと、公開リポジトリでは GitHub にログインしただれでも落とせてしまう。

### CLI

- `cli/package.json` の `version` は手で上げる。main に入るたびに npm に出ているバージョンと比べ、違うときだけ公開する。npm は同じバージョンを2回公開できない
- CLI のファイルが変わらない push でも比べる。待っている実行が取り消されても、次の実行で公開できるようにするためだ（2章）
- 公開は Web のデプロイが成功してから行う。新しい API を使う CLI が、古い API のまま出ないようにするためだ
- npm へは trusted publishing（OIDC）で公開する。ジョブに `id-token: write` と `environment: npm-publish` を付け、npm のトークンは GitHub に置かない。トークンを置かないので、漏れる心配がない
- 公開できたら、タグ `enikki-cli@<バージョン>` と GitHub のリリースを作る。リリースの本文は `gh release create --generate-notes` で、前のタグからマージした PR の一覧にする。公開のあとでリリースの作成だけが落ちたときは、再実行しても公開済みとして飛ばされるので、手で `gh release create` を打つ
- 準備として、`cli/package.json` に `repository` を書いた。npm 側の準備は「最初の1回にすること」の4〜8にまとめた
- `enikki-cli` は npm にまだないので、最初の1回は手元から公開することになりそう。npm の文書には書いておらず、まだ確かめていない。npm にまだないあいだは、CI は公開を飛ばす
- 公開は `vp pm publish`（pnpm）で行う。npm の `publish` は `devDependencies` の `catalog:` を書き換えずに公開してしまう

### 最初の1回にすること

Web の準備は、このワークフローを main に入れたらすぐに行う。

1. Cloudflare で API トークンを作る。権限は上の3つにし、使えるアカウントはこのアプリのアカウントだけにする
2. GitHub の **Settings** の **Environments** で `production` を作り、トークンを secret `CLOUDFLARE_API_TOKEN` として入れる。「Deployment branches and tags」は **Selected branches and tags** にして `main` だけを足す。ほかのブランチの実行に secret を渡さないためだ
3. 手元の `web/` で `vp exec void deploy --platform cloudflare` を打つ。書き足された `web/void.lock.json` をコミットし、PR で main に入れる

CLI の準備は、CLI が使える形になり、最初のリリースを出すときに行う。今の `cli/` は雛形なので、まだ npm に出さない。

4. GitHub の **Environments** で `npm-publish` を作り、「Deployment branches and tags」を `production` と同じく `main` だけにする
5. 手元の `cli/` で `vp pm publish` を打ち、`enikki-cli` を npm に出す
6. npm のパッケージの設定で、Trusted Publisher に GitHub Actions を登録する。ワークフローは `ci.yml`、environment は `npm-publish` にする
7. 登録から2日以内に、`version` を上げた PR を main に入れ、CI から公開する
8. CI から公開できたら、npm のパッケージの設定で「Require two-factor authentication and disallow tokens」を選ぶ

## 6. 選ばなかった方法

| 方法                                           | 選ばなかった理由                                                                        |
| ---------------------------------------------- | --------------------------------------------------------------------------------------- |
| 画面の E2E も CI で回す                        | CI でログインした状態を作ることになり、仕組みが複雑になる                               |
| API のテストをブラウザなしの設定で動かす       | `vp dev` を別に起動することになる。Chromium を取る時間は3秒ほどで、効き目が小さい       |
| dev ブランチを挟む                             | マージが2回になり、試しの環境がもう1つ要る。続けてデプロイするなら GitHub Flow で足りる |
| Web にもタグとリリースを付ける                 | 利用者がバージョンを選べないので、番号で伝える相手がいない                              |
| changesets で CLI のバージョンを上げる         | PR ごとに説明のファイルを足す手間が増える                                               |
| npm のトークンを secret に入れる               | 漏れると、だれでも `enikki-cli` を公開できる                                            |
| 次のマージが来たらデプロイを止める             | migration の途中で止まるおそれがある                                                    |
| デプロイの前に D1 を書き出して artifact に置く | 公開リポジトリでは、だれでも日記の中身を落とせる                                        |

## 7. まだ確かめていないこと

- npm にまだないパッケージで、最初の公開から trusted publishing を使えるか
- `deploy-web` と `publish-cli` が GitHub の上で通るか。どちらも main への push でしか動かない
- lock があるときに、CI の `void deploy` が手元で聞かれるような確認を求めずに通るか
- pnpm の trusted publishing で、npm のトークンなしに公開できるか
- `void deploy` で出したものが Cloudflare のデプロイの履歴にどう見えるか
