import { expect, it } from "vite-plus/test";

import { toJstDate } from "./jst-date";

it.each([
  ["2026-11-07T14:59:59.999Z", "2026-11-07"],
  ["2026-11-07T15:00:00.000Z", "2026-11-08"],
  ["2026-12-31T14:59:59.999Z", "2026-12-31"],
  ["2026-12-31T15:00:00.000Z", "2027-01-01"],
])("%s は、日本時間の %s になる", (instant, date) => {
  expect(toJstDate(new Date(instant))).toBe(date);
});
