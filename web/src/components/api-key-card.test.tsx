import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vite-plus/test";

import { ApiKeyCard } from "./api-key-card";

const render = (props: { createdOn?: string; newKey?: string; hasError?: boolean }) =>
  renderToStaticMarkup(
    <ApiKeyCard
      createdOn={props.createdOn}
      newKey={props.newKey}
      hasError={props.hasError ?? false}
      onCreate={async () => {}}
    />,
  );

it("キーがまだないときは、作るボタンだけが出る", () => {
  const html = render({});
  expect(html).toContain("API キーを作る");
  expect(html).not.toContain("作り直す");
});

it("作った直後は、キーと貼り付け方が出て、作り直すボタンは出ない", () => {
  const html = render({ createdOn: "2026-11-10", newKey: "NewKey" });
  expect(html).toContain("<code>NewKey</code>");
  expect(html).toContain("コピー");
  expect(html).toContain("この画面を離れると、もう表示できません");
  expect(html).not.toContain("作り直す");
});

it("キーがすでにあるときは、作った日と作り直すボタンが出る", () => {
  const html = render({ createdOn: "2026-01-05" });
  expect(html).toContain("2026年1月5日に作ったキーを使っています");
  expect(html).toContain("作り直す");
  expect(html).not.toContain("<code>");
});

it("作れなかったときは、そのことが出る", () => {
  expect(render({ hasError: true })).toContain("API キーを作れませんでした");
  expect(render({})).not.toContain("API キーを作れませんでした");
});
