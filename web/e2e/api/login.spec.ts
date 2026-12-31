import { expect, test } from "@playwright/test";

for (const provider of ["github", "google"]) {
  test(`${provider} のログインは、OAuth アプリに登録した URL へ戻る`, async ({
    request,
    baseURL,
  }) => {
    const response = await request.post("/api/auth/sign-in/social", {
      data: { provider, callbackURL: "/" },
    });
    expect(response.status()).toBe(200);
    const { url } = await response.json();
    expect(new URL(url).searchParams.get("redirect_uri")).toBe(
      `${baseURL}/api/auth/callback/${provider}`,
    );
  });
}

test("state が無効なまま戻ってくると、ログインの画面へ移る", async ({ request }) => {
  const response = await request.get("/api/auth/callback/github?code=a&state=invalid", {
    maxRedirects: 0,
  });
  expect(response.headers().location).toBe("/login?error=state_mismatch");
});

test("メールとパスワードでは登録できない", async ({ request, baseURL }) => {
  const response = await request.post("/api/auth/sign-up/email", {
    // Origin がないと、登録できるかを見る前に 403 で断られる
    headers: { origin: baseURL ?? "" },
    data: { name: "a", email: "a@example.com", password: "example-password-123" },
  });
  expect(response.status()).toBe(400);
  expect(await response.json()).toMatchObject({ code: "EMAIL_PASSWORD_SIGN_UP_DISABLED" });
});
