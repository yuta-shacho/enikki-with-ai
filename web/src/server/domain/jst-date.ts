// 日本時間は UTC より9時間進んでいて、夏時間がない
const jstOffset = 9 * 60 * 60 * 1000;

/** 瞬間を、日本時間の暦の日付（`2026-11-07`）にする */
export const toJstDate = (instant: Date) =>
  new Date(instant.getTime() + jstOffset).toISOString().slice(0, 10);
