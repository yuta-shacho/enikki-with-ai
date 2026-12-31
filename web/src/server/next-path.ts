// ログインしたあとの戻り先。外のサイトへ飛ばすリンクを作らせないための決まりは docs/screen-design.md の5章に書いた

const origin = "https://next.invalid";

/** 戻り先に使えない値なら `/` を返す */
export function toNextPath(next: string | undefined): string {
  if (!next?.startsWith("/")) {
    return "/";
  }
  // ブラウザは URL のタブと改行を捨てるので、"/\t/evil.example" も外のサイトになる。同じ読み方をしてから確かめる
  const url = URL.parse(next, origin);
  if (url?.origin !== origin) {
    return "/";
  }
  const path = url.pathname + url.search + url.hash;
  return path.startsWith("//") ? "/" : path;
}

export const toLoginPath = (next: string) => `/login?next=${encodeURIComponent(next)}` as const;
