// shortcut: void init の見本の API を開いている。最初の API を作ったら、その API のテストに置き換える
import { expect, test } from "@playwright/test";

test("API が JSON を返す", async ({ request }) => {
  const response = await request.get("/api/hello");
  expect(response.status()).toBe(200);
  expect(await response.json()).toMatchObject({ message: "Hello from Void" });
});
