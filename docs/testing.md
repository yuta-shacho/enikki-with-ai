# テスト

テストの動かし方と書き方の決めごとをまとめる。コマンドは [開発環境と起動手順](dev-environment.md) の4章にある。

## 1. テストの流れ

![テストの流れ](diagrams/test-flow.excalidraw.svg)

コマンドごとに、読む設定と動くファイルは次のとおり。

![コマンドごとのテストの流れ](diagrams/test-commands.excalidraw.svg)

- `vp test` は Node.js の上で動き、Worker は起動しない。D1 が要るテストだけ、テストの中で Miniflare を起動する
- `vp run e2e` では、[e2e](https://e2e.com/) が `vp dev` を起動して、ブラウザと API で確かめる。`vp dev` がすでに起動していれば、そのサーバーを使う
- `vp run e2e:agent` は、文章で頼んだ操作を AI にさせるテストだけを動かす。`vp run e2e` では動かない（5章）
- CI でテストを回す Node.js とジョブの分け方は、[CI と CD](ci-cd.md) に書いた

## 2. どこを何で確かめるか

確かめたいことを上の質問から順に当てはめ、最初に「はい」になったところのテストで確かめる。

![テストの選び方](diagrams/test-decision.excalidraw.svg)

| 場所                  | 確かめ方                 | 見ること                                                                             |
| --------------------- | ------------------------ | ------------------------------------------------------------------------------------ |
| `src/server/domain/`  | 単体                     | 状態を変える関数の返り値                                                             |
| `src/server/usecase/` | 単体                     | 読み書きの型に Map の偽物を渡して、手順を動かす                                      |
| `src/server/adapter/` | 結合（Miniflare）        | SQL と表の制約が D1 で効くか                                                         |
| `routes/api/`         | 結合（e2e の `request`） | API キーを付けて送ったときの、ステータスコードと返り値                               |
| `src/components/`     | コンポーネント           | props に合わせて、出るボタンや文字が変わるか                                         |
| `pages/`              | E2E                      | 画面をまたぐ操作や、タブと再読み込みが絡む動き                                       |
| `cli/`                | 単体、結合               | 計算は単体で確かめる。ファイルと通信は、一時フォルダとテスト用のサーバーを相手にする |

- 画面の中の判断（`next` の検査、一言が140字までか）は関数に切り出して、単体で確かめる
- コンポーネントは `react-dom/server` の `renderToStaticMarkup` で HTML にして確かめる
- テストは確かめるコードの隣に `*.test.ts` か `*.test.tsx` で置く。`pages/` と `routes/` には置かない。void が、そこに置いたファイルを画面やルートとして扱うためだ
- E2E は `*.e2e.ts` で置く。API のテストは `web/e2e/api/`、画面のテストは `web/e2e/pages/`、AI に操作させるテストは `web/e2e/agent/` に置く。`web/e2e/login/` は、ログインした状態を保存するためだけに使う（5章）。CI では `vp exec e2e run e2e/api` で、API のテストだけを回す

[画面の設計](screen-design.md) の7章の場面のうち、次の5つは振り分けを決めた。残りの場面は、その画面を作る Issue で決める。

| 場面                                              | 確かめ方                                                        |
| ------------------------------------------------- | --------------------------------------------------------------- |
| `/login?next=//evil.example` を開いてログインする | `next` を検査する関数の単体                                     |
| 一言に141字を書いて送る                           | 140字までかの判断は単体。入力が残ってメッセージが出ることは E2E |
| 2つのタブで AI タイプを切り替えて再読み込みする   | E2E                                                             |
| ハンコを押していない絵日記を開く                  | コンポーネント。「一言」のボタンが出ないか                      |
| ▶ の日を開き、ハンコを押してから一言を書く        | E2E                                                             |

## 3. D1 と R2

`adapter/` のテストは、Miniflare で立てた D1 を相手にする。`vi.mock()` で `void/db` を差し替えると SQL が D1 に届かず、正しいかを確かめられないためだ。Miniflare は Cloudflare の実行環境（workerd）と D1、R2 を手元で動かす道具で、`vp dev` も使っている。

- `src/server/adapter/local-d1.ts` の `startLocalD1()` が D1 を立て、`db/migrations` を当てる
- `adapter/` の関数は `db` を引数で受け取る。本番では `void/db` の `db` を、テストでは `createDb(d1)` を渡す。`void/db` の `db` は、リクエストを処理している間しか使えない
- `adapter/` のテストは `adapter/` に置く。lint で `void/db` を import できるのは、`adapter/` と `db/` だけだ
- R2 も、使う `adapter/` を書くときに、同じように Miniflare で立てる

```ts
// src/server/adapter/local-d1.test.ts を短くしたもの
const local = await startLocalD1();
const db = createDb(local.d1);
await db.insert(userTable).values(user("user-a"));
await db.insert(enikki).values(enikkiRow());
expect(await db.select().from(enikki)).toEqual([enikkiRow({ stamp: null, comment: null })]);
```

## 4. テストデータ

- domain の値は、値を検査して型を付ける domain の関数で作る。`src/server/` では lint で `as` を禁止しているので、`as` で型を付けない
- D1 の行は、テストの中で Drizzle の `insert` で入れる。既定の値を持つ行を返す関数を置き、確かめたい列だけを変える
- 古い CLI からの提出を受け付けるかは、CLI のバージョンごとに送る JSON を fixture に残し、単体で確かめる
- 絵の画像は、リポジトリに置いた1枚を使い回す
- E2E のデータは、開発専用の画面のボタンで入れる。押し直しても同じ日の絵日記が重ならないようにする方法は、その画面を作るときに決める
- `void db seed` は E2E の前に流さない。手元の DB を作り直すので、ログインした利用者とセッションも消える

## 5. E2E とログイン

[開発環境と起動手順](dev-environment.md) の5章の手順のうち、ログイン（2）と、手元の `enikki` での提出（4）は手で行い、残りは e2e で自動にする。

- GitHub と Google のログインは自動にしない。自動にすると、本物のアカウントのパスワードをテストに持たせることになる
- CLI の側は、`cli/` の結合テストで確かめる
- ログインは、ボタンを押すと GitHub か Google の画面へ移るところまでを自動で確かめる。ログインしたあとの画面は、手でログインして保存した状態を使って確かめる
- ブラウザは Chromium だけを使う。入っていなければ、`vp run e2e` が自動で入れる
- e2e は、匿名の利用状況を開発元に送る。CI では環境変数 `E2E_TELEMETRY_DISABLED` で止めた。手元で止めるには `vp exec e2e telemetry disable` を打つ

### ログインした状態を使い回す

ログインは手で1回だけして、その状態を次からの E2E で使い回す。

1. `web/.env` に手元用の OAuth アプリの値を書く（[開発環境と起動手順](dev-environment.md) の3章）
2. `web/` で `vp run e2e:login` を打つ。ブラウザが開くので、5分以内にログインする。ログインすると、状態が `web/.e2e-login.json` に保存され、ブラウザは閉じる

- ログインが要るテストは、`@e2e-dev/web` の `test` の代わりに `web/e2e/saved-login.ts` の `test` で書き、`loginUser` を受け取る。`loginUser.name` に、ログインしている利用者の名前が入っている
- 保存していなければ、そのテストは飛ばされる。CI でも、保存したファイルがないので飛ばされる
- 7日間使わないとログインが切れる。切れるとテストが落ちて、保存し直すように出る。`web/.void/` を消したときも同じだ
- 別のワークツリーの `vp dev` が動いていると、E2E はそのサーバーを使うので、切れていないログインでも落ちる。保存し直すと、使えるログインを上書きしてしまう。保存し直す前に、5173 番で動いているのがこのワークツリーの `vp dev` かを確かめる
- 保存するのは、このアプリの Cookie だけだ。GitHub と Google の Cookie は入らない
- `web/.e2e-login.json` があれば、手元のサーバーにその人として入れる。git にも Docker イメージにも入れない
- e2e の `session.save()` は1回の実行が終わると消えるので、保存と読み込みは自分で書いた

### AI に操作させるテスト

操作は、ふつう locator で書く。画面の案内だけで目的の画面に着けるかを確かめたいときは、`agent.act` に文章で頼み、AI に操作させる。いまあるのは、まちがった URL を開いた人がログインの画面まで進めるかを確かめるテストだけだ。

- 手元で `vp run e2e:agent` を打って動かす。CI では動かさない。`vp exec e2e run` をフォルダを付けずに打つと、このテストも動き、利用枠を使う
- AI は、手元に入っている Claude Code で動く。2.1.327 以上を入れ、`claude` を開いてログインしておく。使った分は Claude のプランの利用枠から引かれる
- API キーは要らない。環境変数 `ANTHROPIC_API_KEY` があると、ログインではなくそのキーが使われ、API の料金がかかる
- モデルは Sonnet で、`web/e2e.config.ts` に書いてある
- 頼んだ文章と、画面の構造と文字が Anthropic に送られる。画像も、AI が求めれば送られる。本物の絵日記が出る画面では動かさない
- AI は URL を直接開くことも、前の画面へ戻ることもできる。画面の案内が消えても通ってしまうので、どちらかをしたら `onAction` でテストを落とす
- できたかどうかは、URL と locator を `expect` で確かめる。`agent.assert` は AI に判定させるうえ、毎回モデルを呼ぶので使わない（7章）
- AI の操作は `web/.e2e/cache/` に記録され、次からはモデルを呼ばずに同じ操作を繰り返す。画面が変わって記録と合わなくなると、AI が操作し直して記録を書き換える。記録を使わずに動かすには、`vp run e2e:agent --no-cache` を打つ
- 記録は git に入れない。このテストは手元でしか動かさず、記録がなければ AI が操作して作り直すためだ

## 6. lint と型チェック

- テストのファイルにも、ほかのコードと同じ lint のルールを当てる
- `web/e2e/` と `web/e2e.config.ts` も、`web/tsconfig.json` の `include` に入れて型チェックする
- `src/` のテストでファイルを読むときは、`node:fs` ではなく Vite の `import.meta.glob` を使う。`web/` には `void` を通して Node.js の型も入るので、`node:fs` を使っても型チェックでは気づけない

## 7. 選ばなかった方法

| 方法                                                 | 選ばなかった理由                                                                                  |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `vi.mock()` で `void/db` を差し替える                | void の文書が勧める方法だが、SQL を確かめられない                                                 |
| `@cloudflare/vitest-pool-workers`                    | 0.23.0 は Vitest 4 向けで、Vite+ の Vitest 5.1.1 では使えない                                     |
| Vitest のブラウザモード                              | コンポーネントは、HTML にすれば Node.js で確かめられる                                            |
| `better-sqlite3`                                     | D1 とは別の driver になり、本番と同じ書き方で確かめられない                                       |
| `void/_env` の `withRuntimeEnv`                      | 動いたが、void の文書に載っていない                                                               |
| 画面のテストをすべて `agent.act` で書く              | 画面が変わるたびにモデルを呼び、時間と利用枠を使う。決まったボタンを押すだけなら locator で書ける |
| `agent.assert` で確かめる                            | 記録が効かず、毎回モデルを呼ぶ。同じ画面でも、判定が変わることがある                              |
| AI の操作に API キーを使う                           | 使った分だけ料金がかかり、キーの管理も増える                                                      |
| Playwright Test を残して、e2e と並べて使う           | 同じことを確かめる道具が2つになる。いまのテストはすべて e2e で書ける                              |
| メールとパスワードのログインを、手元でだけ有効にする | 方法が void の文書になく、設定を間違えると本番でも有効になる                                      |

## 8. まだ確かめていないこと

- Miniflare 5 はベータ版だ。`miniflare` は、void 1.9.1 が求める範囲（`^5.20261110.1-beta`）の下限の `5.20261110.1-beta` に固定した。void を上げるときは、`miniflare` も一緒に上げる
- Miniflare で立てた R2 を、`void/storage` の `createStorage` に渡して使えるか
- `createDb` が返す型と、既定の `db` の型が同じか
- 本物の Google で、`vp run e2e:login` を使って状態を保存できるか。GitHub では、保存と、次の実行での使い回しが動いた。Google は自動操作のブラウザでのログインを断ることがある。そのときは GitHub でログインする
