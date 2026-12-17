#!/bin/bash
# grid.sh — 한 장 다시: 집 자리 셋 × 밤 셋 × S 넷(한 밤 · 맨몸 마을 사람 + 플레이어 옷 30) / 열 겨울 × 불 꺼짐 1 ~ 3밤 × S 넷(마을 사람 · 낮엔 밖)
cd "$(dirname "$0")"
declare -A HS=([center]="0,0,1" [edge]="0,0,0.93" [windy]="62672,5520,0.5743")
: > nights.jsonl; : > winters.jsonl
for S in 0 0.05 0.08 0.135; do for D in 331 3619 29521; do
  for h in center edge windy; do T2070_WARM=0 T2074_HOUSE=${HS[$h]} T1958_COLD_SHELTER=$S node t2074-bot.js night $S $D vil 2>/dev/null | grep '^{' | sed "s/^{/{\"row\":\"$h\",/" >> nights.jsonl; done
  T2070_WARM=30 T2074_HOUSE=${HS[center]} T1958_COLD_SHELTER=$S node t2074-bot.js night $S $D nude 2>/dev/null | grep '^{' | sed "s/^{/{\"row\":\"player30\",/" >> nights.jsonl
done; done
jobs=()
for S in 0 0.05 0.08 0.135; do for h in center edge windy; do for SP in 1 2 3; do for Y in 1 2 3 4 5 6 7 8 9 10; do
  echo "$S $h $SP $Y"; done; done; done; done > wjobs.txt
cat wjobs.txt | xargs -P 4 -L 1 bash -c 'S=$0; h=$1; SP=$2; Y=$3; case $h in center) H=0,0,1;; edge) H=0,0,0.93;; windy) H=62672,5520,0.5743;; esac; T2070_WARM=0 T2070_SPELL=$SP T2074_HOUSE=$H T1958_COLD_SHELTER=$S node t2074-bot.js winter $S $Y vilout 2>/dev/null | grep "^{" | sed "s/^{/{\"row\":\"$h\",\"spell\":$SP,/"' >> winters.jsonl
