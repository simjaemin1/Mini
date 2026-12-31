#!/bin/bash
# [T2480] 판 모두 하나씩 — bash all.sh <꼬리> <세계:N:꼴 …>   세계 w(켠 겨울 날 319) · s(봄 첫날 새 세계) · 꼴 one(어촌1 한 마을) · far(여러 마을) · N=1 은 l · n 하나씩
D=$(cd "$(dirname "$0")" && pwd); T=$1; shift; FAR=(어촌1 임업1 광산4 농촌22 광산1 어촌11 농촌4 임업2 광산3 농촌15 어촌13 농촌10)
for c in "$@"; do IFS=: read -r w n how st <<< "$c"; G=(); for ((i=0;i<n;i++)); do [ "$how" = one ] && G+=(어촌1) || G+=("${FAR[$i]}"); done
  [ $w = w ] && B="/home/user/w/winter.db 319" || B="none 0"; bash $D/run.sh "$T-$w$n$how${st:-}" $B "${st:-lnsq}" "$(IFS=,; echo "${G[*]}")"; done
