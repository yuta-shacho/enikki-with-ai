# PR の本文に入れる図

伝えたいことに合う図を下の表から選びます。図に入れるのは、要点を伝えるのに要る呼び出し、ファイル、状態、境界だけです。Mermaid の図は GitHub で図として表示されます。

| 伝えたいこと | 図 |
|---|---|
| 条件による分岐、処理の手順 | フローチャート |
| 部品どうしのやり取りと、その順番（呼び出し、API、イベント） | シーケンス図 |
| 状態と、状態が変わるきっかけ | 状態遷移図 |
| テーブルやデータどうしの関係 | ER 図 |
| 型やクラスの関係 | クラス図 |
| モジュールやサービスの構成と依存 | 構成図 |
| ファイルの配置 | ファイルの木 |
| UI の構成 | コンポーネントの木 |

1つの図には1つの観点だけを描きます。呼び出しの順番と状態の遷移のように観点が違えば、図を分けます。

ノードの文字に `()`、`[]`、`{}`、`:` などの記号を入れるときは、`A["Cookie (HttpOnly)"]` のように `"` で囲みます。囲まないと GitHub で図が表示されません。

## フローチャート

```mermaid
flowchart TD
    A[保存ボタン] --> B{内容が変わった?}
    B -->|いいえ| C[キャッシュした結果を返す]
    B -->|はい| D[新しい内容を書き込む]
    D --> E[新しい結果を返す]
```

## シーケンス図

```mermaid
sequenceDiagram
    participant User
    participant UI
    participant API
    User->>UI: コマンドを選ぶ
    UI->>API: 展開したプロンプトを送る
    API-->>UI: 結果を返す
```

## 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> 下書き
    下書き --> 公開中: 公開する
    公開中 --> 下書き: 取り下げる
    公開中 --> [*]: 削除する
```

## ER 図

```mermaid
erDiagram
    USER ||--o{ SESSION : "持つ"
    SESSION {
        string id
        datetime expires_at
    }
```

## クラス図

```mermaid
classDiagram
    class Storage {
        <<interface>>
        +get(key)
        +set(key, value)
    }
    Storage <|.. CookieStorage
```

## 構成図

```mermaid
flowchart LR
    subgraph web["apps/web"]
        Page[SessionPage]
    end
    subgraph api["apps/api"]
        Route["POST /sessions"]
    end
    Page -->|fetch| Route
    Route --> DB[(PostgreSQL)]
```

## ファイルの木とコンポーネントの木

`diff` のブロックで書き、新しいものの行頭に `+`、消したものの行頭に `-` を付けます。GitHub では `+` の行が緑、`-` の行が赤で表示されます。`#` のあとに役割か変えたことを一言書きます。

```diff
 src/
 ├── commands/
+│   └── show-me.ts       # 🆕 スラッシュコマンドを展開する
 ├── sessions/
 │   └── store.ts         # ✏️ 期限切れのセッションを消す
-└── transport.ts         # 🗑️ transport/ に分けた
+└── transport/
+    ├── client.ts        # 🆕 API にリクエストを送る
+    └── stream.ts        # 🆕 応答を順に受け取る
```

```diff
 <SessionPage> (apps/web/src/routes/session.tsx)
   useSessionEvents()
   <SessionToolbar>
+    <RunSkillButton />   (packages/ui)
   <SessionTimeline>
+    <SkillResultCard />
```

## Mermaid の図で変わった所を示す

周りの形がすでにあり、何が変わったかが要点のときは、変わった所に色を付けます。ほとんどが新しいコードのときは、色を付けずに全体を描きます。

フローチャートと構成図では `classDef` を使います。

```mermaid
flowchart LR
    A[ログイン] --> B[セッションを作る]
    B --> C[Cookie に保存する]
    B -.-> D[localStorage に保存する]
    classDef added stroke:#2da44e,stroke-width:3px
    classDef removed stroke:#cf222e,stroke-dasharray:5 5
    class C added
    class D removed
```

シーケンス図では増えたやり取りを `rect` で囲みます。

```mermaid
sequenceDiagram
    participant UI
    participant API
    UI->>API: ログインする
    rect rgba(46, 160, 67, 0.15)
        API->>API: 期限切れのセッションを消す
    end
    API-->>UI: Cookie を返す
```
