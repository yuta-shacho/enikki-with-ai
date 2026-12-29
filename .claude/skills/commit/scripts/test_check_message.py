#!/usr/bin/env python3
"""check_message.py の確認。`python3 test_check_message.py` で動かす。"""
from check_message import check

assert check("feat(auth): ログイン画面を追加\n") == []
assert check("fix!: 日付の判定を日本時間に変更\n\n同じ日の2枚目を弾くため。\n") == []
assert check("ログイン画面を追加\n")  # type がない
assert check("feat: " + "あ" * 34 + "\n")  # 6 + 68 = 74 桁
assert check("feat: ログイン画面を追加。\n")  # 末尾の句点
assert check("feat: ログイン画面を追加\n本文\n")  # 空行がない
assert check("feat: 追加\n\n1\n2\n3\n4\n")  # 本文が4行
assert check("feat: 追加\n\n1\n2\n3\n", max_body=2)
assert check("feat: 追加\n\nCo-Authored-By: Claude <noreply@anthropic.com>\n")
assert check("feat: 追加\n# git のコメント行は数えない\n") == []
print("ok")
