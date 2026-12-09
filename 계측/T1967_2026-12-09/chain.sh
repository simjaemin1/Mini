#!/bin/bash
# [T1967] J6 맨 끝 화면(t1939-pics still: 9/1 · 10/31 · 11/20 · 1/15 — 끔 둘 · 켬 하나 · + 켬+today 하나) → 느린 망 줄
cd /home/user/Mini-prod
P=계측/T1967_2026-12-09
for a in off1:0:0 off2:0:0 on1:: on1t::1; do
  IFS=: read name first today <<<"$a"
  mkdir -p $P/pix/$name
  env ${first:+T1947_LEAF_FIRST=$first} ${today:+T1967_LEAF_TODAY=$today} node scripts/t1939-pics.js still $P/pix/$name > $P/pix/$name.log 2>&1
  echo "J6 $name exit $? $(date -u +%H:%M)" >> $P/PROGRESS.md
done
touch $P/gates/J6.done
cd $P && bash drive2.sh "$@"
