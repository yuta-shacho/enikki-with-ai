import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import { flushSync, useFormStatus } from "react-dom";

type Props = {
  /** キーを作った日（`2026-11-10`）。キーがまだなければ undefined */
  createdOn: string | undefined;
  /** 作ったばかりのキー。作った直後にだけ入っている */
  newKey: string | undefined;
  hasError: boolean;
  onCreate: () => Promise<void>;
};

// ボタンを onClick にすると、JavaScript を読み終える前に押したときに何も起きない。form の action なら、React が読み終えたあとに送り直す
export function ApiKeyCard({ createdOn, newKey, hasError, onCreate }: Props) {
  const [hiddenKey, setHiddenKey] = useState<string>();

  useEffect(() => {
    // ブラウザは離れた画面を取っておき、「戻る」でそのまま出すことがある（bfcache）。no-store でも取っておくかはブラウザしだいなので、離れるときにキーを消す
    const hide = () => {
      flushSync(() => setHiddenKey(newKey));
    };
    window.addEventListener("pagehide", hide);
    return () => window.removeEventListener("pagehide", hide);
  }, [newKey]);

  return (
    <section>
      <h1>API キー</h1>
      {hasError && <p role="alert">API キーを作れませんでした。もう一度お試しください。</p>}
      {newKey !== undefined && newKey !== hiddenKey ? (
        <NewKey apiKey={newKey} />
      ) : createdOn === undefined ? (
        <>
          <p>AI が絵日記を提出し、消費トークン量を記録するためのキーです</p>
          <form action={onCreate}>
            <CreateButton>API キーを作る</CreateButton>
          </form>
        </>
      ) : (
        <ExistingKey createdOn={createdOn} onCreate={onCreate} />
      )}
    </section>
  );
}

function NewKey({ apiKey }: { apiKey: string }) {
  const [isCopied, setIsCopied] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(apiKey).then(
      () => setIsCopied(true),
      // 断られても、キーは画面から選んで写せる
      () => setIsCopied(false),
    );
  };

  return (
    <>
      <p>
        <code>{apiKey}</code>{" "}
        <button type="button" onClick={copy}>
          {isCopied ? "コピーしました" : "コピー"}
        </button>
      </p>
      <p>ターミナルで enikki login を打ち、このキーを貼り付けてください</p>
      <p>この画面を離れると、もう表示できません</p>
    </>
  );
}

function ExistingKey({
  createdOn,
  onCreate,
}: {
  createdOn: string;
  onCreate: () => Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const messageId = useId();
  const [year, month, day] = createdOn.split("-").map(Number);

  const recreate = async () => {
    await onCreate();
    // 作れたら、この部品ごと消える。作れなかったら、閉じてエラーを見せる
    dialog.current?.close();
  };

  return (
    <>
      <p>
        {year}年{month}月{day}日に作ったキーを使っています
      </p>
      <form action={() => dialog.current?.showModal()}>
        <button type="submit">作り直す</button>
      </form>
      <dialog ref={dialog} aria-labelledby={messageId}>
        <p id={messageId}>古いキーは使えなくなります。CLI で enikki login をやり直してください</p>
        <form method="dialog">
          <button type="submit">やめる</button>
        </form>
        <form action={recreate}>
          <CreateButton>作り直す</CreateButton>
        </form>
      </dialog>
    </>
  );
}

function CreateButton({ children }: { children: ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending}>
      {children}
    </button>
  );
}
