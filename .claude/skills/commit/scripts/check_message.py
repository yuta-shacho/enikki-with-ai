#!/usr/bin/env python3
"""コミットメッセージが利用者の規則に合うかを確かめる。ファイルか標準入力から読む。

使い方: check_message.py [--max-body N] [ファイル]
合えば何も出さずに終了コード0、合わなければ指摘を出して1で終わる。
"""
import argparse
import re
import sys
import unicodedata

TYPES = "feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert"
SUBJECT = re.compile(rf"^({TYPES})(\([A-Za-z0-9._/-]+\))?!?: \S")
ATTRIBUTION = re.compile(r"co-authored-by:|generated with \[?claude", re.IGNORECASE)
# git log --oneline と GitHub の一覧で、要約が切れずに1行で見える幅
MAX_WIDTH = 72


def width(text):
    return sum(2 if unicodedata.east_asian_width(c) in "WF" else 1 for c in text)


def check(message, max_body=3):
    lines = [line for line in message.rstrip("\n").split("\n") if not line.startswith("#")]
    if not lines or not lines[0].strip():
        return ["1行目（要約）が空です"]
    subject, rest = lines[0], lines[1:]
    errors = []
    if not SUBJECT.match(subject):
        errors.append(f"1行目が `type(scope): 要約` の形ではありません（type: {TYPES.replace('|', ', ')}）")
    if width(subject) > MAX_WIDTH:
        errors.append(f"1行目が長すぎます（{width(subject)}/{MAX_WIDTH} 桁。全角は2桁）")
    if subject.endswith(("。", ".")):
        errors.append("1行目の末尾の句点を外してください")
    if rest and rest[0].strip():
        errors.append("1行目と本文の間に空行を入れてください")
    body = [line for line in rest if line.strip()]
    if len(body) > max_body:
        errors.append(f"本文が{len(body)}行あります。{max_body}行以内にしてください")
    errors += [f"本文の行が長すぎます（{width(line)}/{MAX_WIDTH} 桁）: {line}" for line in body if width(line) > MAX_WIDTH]
    if ATTRIBUTION.search(message):
        errors.append("Co-Authored-By などの帰属の行を消してください")
    return errors


def main():
    parser = argparse.ArgumentParser(description="コミットメッセージを確かめる")
    parser.add_argument("file", nargs="?", help="メッセージのファイル。省くと標準入力を読む")
    parser.add_argument("--max-body", type=int, default=3, help="本文の最大行数（空行を除く。既定は3）")
    args = parser.parse_args()
    message = open(args.file, encoding="utf-8").read() if args.file else sys.stdin.read()
    errors = check(message, args.max_body)
    for error in errors:
        print(f"NG: {error}")
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
