import { defineAuth } from "void/auth";

export default defineAuth(({ defaults }) => ({
  ...defaults,
  // state が無効だと errorCallbackURL を読めず、Better Auth の英語のエラー画面で止まる。その場合もログインの画面へ戻す
  onAPIError: { errorURL: "/login" },
}));
