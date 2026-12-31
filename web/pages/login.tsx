import { useState } from "react";
import { auth } from "void/client";

import type { Props } from "./login.server";

export default function LoginPage({ next, retryPath, failed }: Props) {
  const [hasError, setHasError] = useState(failed);

  // 成功すると GitHub か Google の画面へ移る
  const signIn = async (provider: "github" | "google") => {
    try {
      const { error } = await auth.signIn.social({
        provider,
        callbackURL: next,
        errorCallbackURL: retryPath,
      });
      setHasError(error !== null);
    } catch {
      // 通信が切れていると例外になる。受け止めないと画面が真っ白になる
      setHasError(true);
    }
  };

  // onClick にすると、JavaScript を読み終える前に押したときに何も起きない。form の action なら、React が読み終えたあとに送り直す
  return (
    <main>
      <h1>AI が書く絵日記</h1>
      {hasError && <p role="alert">ログインできませんでした。もう一度お試しください。</p>}
      <form action={() => signIn("github")}>
        <button type="submit">GitHub でログイン</button>
      </form>
      <form action={() => signIn("google")}>
        <button type="submit">Google でログイン</button>
      </form>
    </main>
  );
}
