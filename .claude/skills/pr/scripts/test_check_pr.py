#!/usr/bin/env python3
"""check_pr.py の確認。`python3 test_check_pr.py` で動かす。"""
from check_pr import check

BODY = "Closes #12\n\n## 概要\nログイン画面を追加した。\n"

assert check("ログイン画面を追加 #12\n", BODY) == []
assert check("ログイン画面を追加 #12", "Refs #12\n") == []
assert check("ログイン画面を追加 #12 #13", "Closes #12\nRefs #13\n") == []
assert check("ログイン画面を追加", "## 概要\n", no_issue=True) == []
assert check("", BODY)  # タイトルが空
assert check("feat(auth): ログイン画面を追加 #12", BODY)  # type がある
assert check("ログイン画面を追加。 #12", BODY) == []  # 句点は末尾だけを見る
assert check("ログイン画面を追加。", BODY, no_issue=True)  # 末尾の句点
assert check("ログイン画面を追加", BODY)  # タイトルに番号がない
assert check("ログイン画面を追加 #12", "## 概要\n")  # 本文に Closes がない
assert check("ログイン画面を追加 #12", "Closes #13\n")  # 番号が合わない
assert check("ログイン画面を追加 #12", "Fixes #12\n")  # Closes か Refs だけを認める
assert check("ログイン画面を追加 #12", BODY + "\n🤖 Generated with [Claude Code](https://claude.com/claude-code)\n")
print("ok")
