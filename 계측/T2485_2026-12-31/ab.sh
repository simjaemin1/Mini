#!/bin/bash
# [T2485] 앞뒤 판 — 접속만(약 2분 · 날 안 바뀜 · 셈 관찰기 뗌): bash ab.sh <판이름:팔> …   팔 a 종전(두 손잡이 0) · b 지금 기본
D=$(cd "$(dirname "$0")" && pwd)
for x in "$@"; do IFS=: read -r t arm <<< "$x"; [ $arm = a ] && K=0 || K=1
  T2485_NEWS_TOP=$K T2485_FARM_COL=$K T80_PROF=${PROF:-0} T85_WANT=${T85_WANT:-0.3} T80_SEC=${T80_SEC:-125} CAP=${CAP:-1.2} bash $D/run.sh $t$arm; done; echo done > /home/user/t2485/ab.done
