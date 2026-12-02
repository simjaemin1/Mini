#!/usr/bin/env bash
# t1544-bandit-lines.sh — 껐다 켠 다음날 ~ 끝 날 앞까지 도적 로그 줄(🏴 · D<날> / day <날> 이 든 줄 · ms 시계 뺌)을 안 끊은 판(u230on)과 줄마다 견줌 · 판 폴더 = 지금 폴더
ex(){ grep -h "🏴" "$1" | sed -E 's/ · [0-9.]+ ?ms//g; s/[0-9.]+ ?ms//g' | A=$2 B=$3 perl -ne 'if(/(?:D|day )(\d+)\b/){print if $1>=$ENV{A} && $1<=$ENV{B}}'; }
for x in "c50on 51 79" "c100on 101 129" "c150on 151 179" "c200on 201 229" "c100k0b0on 101 129" "c100off 101 129"; do set -- $x; seg=$(ls $1/seg-*.log | sort -t- -k2 -n | tail -1)
  ex u230on/seg-0.log $2 $3 > /tmp/lu.$$; ex $seg $2 $3 > /tmp/lc.$$
  echo "| $1 | $2 ~ $3 | $(wc -l < /tmp/lu.$$) ↔ $(wc -l < /tmp/lc.$$) | $(diff /tmp/lu.$$ /tmp/lc.$$ | grep -c '^[<>]') |"; done; rm -f /tmp/lu.$$ /tmp/lc.$$
