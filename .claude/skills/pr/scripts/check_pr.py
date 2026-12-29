#!/usr/bin/env python3
"""PR のタイトルと本文が利用者の規則に合うかを確かめる。

使い方: check_pr.py [--no-issue] <タイトルのファイル> <本文のファイル>
合えば何も出さずに終了コード0、合わなければ指摘を出して1で終わる。
"""
import argparse
import re
import sys

PREFIX = re.compile(r"^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\([^)]*\))?!?:", re.IGNORECASE)
TITLE_ISSUES = re.compile(r"(?: #(\d+))+$")
LINK = re.compile(r"^(?:Closes|Refs) #(\d+)\s*$", re.MULTILINE)
ATTRIBUTION = re.compile(r"co-authored-by:|generated with \[?claude", re.IGNORECASE)


def check(title, body, no_issue=False):
    title = title.strip()
    if not title:
        return ["タイトルが空です"]
    errors = []
    if "\n" in title:
        errors.append("タイトルは1行にしてください")
    if PREFIX.match(title):
        errors.append("タイトルの先頭の type（feat: など）を外してください")
    if title.endswith(("。", ".")):
        errors.append("タイトルの末尾の句点を外してください")
    if not no_issue:
        tail = TITLE_ISSUES.search(title)
        title_numbers = set(re.findall(r"\d+", tail.group(0))) if tail else set()
        body_numbers = set(LINK.findall(body))
        if not tail:
            errors.append("タイトルの末尾に ` #issue番号` を付けてください")
        if not body_numbers:
            errors.append("本文に `Closes #番号` か `Refs #番号` の行を入れてください")
        elif tail and title_numbers != body_numbers:
            errors.append(f"タイトルの番号（{sorted(title_numbers)}）と本文の Closes・Refs の番号（{sorted(body_numbers)}）が合いません")
    if ATTRIBUTION.search(title + "\n" + body):
        errors.append("「Generated with Claude Code」や Co-Authored-By などの帰属の行を消してください")
    return errors


def main():
    parser = argparse.ArgumentParser(description="PR のタイトルと本文を確かめる")
    parser.add_argument("title_file", help="タイトルのファイル")
    parser.add_argument("body_file", help="本文のファイル")
    parser.add_argument("--no-issue", action="store_true", help="issue と紐づけない PR のとき、番号の検査を飛ばす")
    args = parser.parse_args()
    title = open(args.title_file, encoding="utf-8").read()
    body = open(args.body_file, encoding="utf-8").read()
    errors = check(title, body, args.no_issue)
    for error in errors:
        print(f"NG: {error}")
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
