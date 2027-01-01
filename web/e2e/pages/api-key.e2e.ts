import type { Browser } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Screen } from "e2e";

import { test } from "../saved-login";

const key = /^[A-Za-z]{64}$/;
const madeOn = /^\d+年\d+月\d+日に作ったキーを使っています$/;

/** 手元の D1 は実行のあとも残るので、キーがまだなければ作り、あれば作り直す */
const createKey = async (screen: Screen) => {
  const create = screen.getByRole("button", "API キーを作る");
  if (await create.isVisible()) {
    await create.click();
  } else {
    await screen.getByRole("button", "作り直す").click();
    await screen.getByRole("dialog").getByRole("button", "作り直す").click();
  }
  await expect(screen.getByText(key)).toBeVisible();
  return await screen.getByText(key).textContent();
};

const expectOnlyDate = async (screen: Screen) => {
  await expect(screen.getByText(madeOn)).toBeVisible();
  await expect(screen.getByText(key)).toBeHidden();
};

/** キーを作る要求を数える */
const countPosts = async (browser: Browser) => {
  const posts: Array<string> = [];
  await browser.route({ method: "POST", url: "**/api-key" }, async (route) => {
    posts.push(route.request.url);
    await route.continue();
  });
  return posts;
};

test("作ったキーは1回だけ出て、再読み込みすると作った日だけになる", async ({
  app,
  browser,
  loginUser: _,
  screen,
}) => {
  const posts = await countPosts(browser);
  await app.open("/api-key");
  const response = browser.waitForResponse({ method: "POST", url: "**/api-key" });
  await createKey(screen);
  // void は、ログインした人への返事をキャッシュに残させない。キーの入った返事もそうなっているか
  expect((await response).headers["cache-control"]).toContain("no-store");
  await browser.reload();
  await expectOnlyDate(screen);
  expect(posts).toHaveLength(1);
});

test("JavaScript を読み終える前に押しても、キーは1回だけ作られる", async ({
  app,
  browser,
  loginUser: _,
  screen,
}) => {
  const posts = await countPosts(browser);
  // 1回作っておき、どの実行でも「作り直す」から始める
  await app.open("/api-key");
  await createKey(screen);

  // 画面の JavaScript の入口を止めておく
  const entry = "**/*virtual:void-pages-client";
  let release!: () => void;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  await browser.route(entry, async (route) => {
    await released;
    await route.continue();
  });
  const requested = browser.waitForRequest(entry);
  const reloaded = browser.reload();
  await requested;
  await expectOnlyDate(screen);
  // ダイアログを開くのにも JavaScript が要るので、ここでは開いた形にしてから、中のボタンを押す
  await browser.evaluate(() => {
    document.querySelector("dialog")?.showModal();
    return null;
  });
  await screen.getByRole("dialog").getByRole("button", "作り直す").click();
  expect(posts).toHaveLength(1);
  release();
  await reloaded;
  await expect(screen.getByText(key)).toBeVisible();
  await browser.reload();
  await expectOnlyDate(screen);
  expect(posts).toHaveLength(2);
});

test("別の画面へ移ってから戻ると、作った日だけになる", async ({
  app,
  browser,
  loginUser: _,
  screen,
}) => {
  const top = screen.getByRole("heading", "AI が書く絵日記");
  await app.open("/api-key");

  await createKey(screen);
  await screen.getByRole("link", "‹ ホームに戻る").click();
  await expect(top).toBeVisible();
  await browser.back();
  await expectOnlyDate(screen);

  await createKey(screen);
  await app.open("/");
  await expect(top).toBeVisible();
  await browser.back();
  await expectOnlyDate(screen);
});

test("作り直す前に確かめ、キーボードだけでやめることも進めることもできる", async ({
  app,
  browser,
  loginUser: _,
  screen,
}) => {
  await app.open("/api-key");
  const oldKey = await createKey(screen);
  await browser.reload();
  const posts = await countPosts(browser);
  const dialog = screen.getByRole("dialog");
  const open = screen.getByRole("button", "作り直す");

  await open.press("Enter");
  await expect(
    dialog.getByText("古いキーは使えなくなります。CLI で enikki login をやり直してください"),
  ).toBeVisible();
  await expect(dialog.getByRole("button", "やめる")).toBeFocused();
  await browser.keyboard.press("Enter");
  await expect(dialog).toBeHidden();
  await open.press("Enter");
  await expect(dialog).toBeVisible();
  await browser.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expectOnlyDate(screen);
  expect(posts).toHaveLength(0);

  await open.press("Enter");
  await expect(dialog).toBeVisible();
  await browser.keyboard.press("Tab");
  await browser.keyboard.press("Enter");
  await expect(screen.getByText(key)).toBeVisible();
  expect(await screen.getByText(key).textContent()).not.toBe(oldKey);
  expect(posts).toHaveLength(1);
});

test("通信が切れていると、作れなかったことが出る", async ({
  app,
  browser,
  loginUser: _,
  screen,
}) => {
  await app.open("/api-key");
  await createKey(screen);
  await browser.reload();
  await browser.route({ method: "POST", url: "**/api-key" }, (route) => route.abort());
  await screen.getByRole("button", "作り直す").click();
  await screen.getByRole("dialog").getByRole("button", "作り直す").click();
  await expect(screen.getByRole("alert")).toHaveText(
    "API キーを作れませんでした。もう一度お試しください。",
  );
  await expectOnlyDate(screen);
});

test("セッションが切れていると、ログイン画面へ移る", async ({
  app,
  browser,
  loginUser: _,
  screen,
}) => {
  await app.open("/api-key");
  await createKey(screen);
  await browser.reload();
  await browser.clearCookies();
  await screen.getByRole("button", "作り直す").click();
  await screen.getByRole("dialog").getByRole("button", "作り直す").click();
  await expect(browser).toHaveURL("/login?next=%2Fapi-key");
});
