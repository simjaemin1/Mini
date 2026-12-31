#!/bin/bash
# [T2483] 앞뒤 판 줄 — 팔: a 종전(값 3) · b 값 4만 · c 둘 다(지금 기본) · v 둘 다 + 견줌(4v). bash ab.sh <판이름:팔:세계:N> …   판틀 = T2480
D=$(cd "$(dirname "$0")/../T2480_2026-12-31" && pwd)
for x in "$@"; do IFS=: read -r t arm w n <<< "$x"; case $arm in a) A=3 L=0;; b) A=4 L=0;; c) A=4 L=1;; v) A=4v L=1;; esac
  T1498_AWAKE=$A T2483_BLD_LIVE=$L T80_PROF=${PROF:-0} T77_GC=176 CAP=3 bash $D/all.sh $t$arm $w:$n:far; done; echo done > /home/user/t2480/ab.done
