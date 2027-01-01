import { Link, action } from "@void/react";
import { useState } from "react";

import { ApiKeyCard } from "../src/components/api-key-card";
import type { Props } from "./api-key.server";

export default function ApiKeyPage({ createdOn, newKey }: Props) {
  const [hasError, setHasError] = useState(false);

  const create = async () => {
    try {
      const { ok } = await action("/api-key");
      setHasError(!ok);
    } catch {
      // 通信が切れたときやサーバーのエラーは例外になる。受け止めないと画面が真っ白になる
      setHasError(true);
    }
  };

  return (
    <main>
      <Link href="/">‹ ホームに戻る</Link>
      <ApiKeyCard createdOn={createdOn} newKey={newKey} hasError={hasError} onCreate={create} />
    </main>
  );
}
