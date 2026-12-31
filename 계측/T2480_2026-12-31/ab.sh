#!/bin/bash
# [T2480] 앞뒤 판 줄 — 팔 셋: a 끔 · b 마을 창만 · c 둘 다. bash ab.sh <판이름:팔:세계:N> …
D=$(cd "$(dirname "$0")" && pwd)
for x in "$@"; do IFS=: read -r t arm w n <<< "$x"; case $arm in a) G=0 C=0;; b) G=1 C=0;; c) G=1 C=1;; esac
  T2480_GI_TURN=$G T2480_CLEAR_MEMO=$C T80_PROF=${PROF:-0} T77_GC=176 CAP=3 bash $D/all.sh $t$arm $w:$n:far; done; echo done > /home/user/t2480/ab.done
