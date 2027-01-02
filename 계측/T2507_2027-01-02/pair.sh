#!/bin/bash
# [T2507] 한 철 다섯 판 — bash pair.sh <철 이름> <세계 db> <날> <포트>  : off1/on1 = 저장 세계를 띄운 첫 마감(끔 · 켬) · A = 안 끈 판 4마감 · C = 2마감 뒤 곱게 끔 · Boff/Bon = C 를 다시 띄운 2마감(끔 · 켬)
set -u; S=$1 W=$2 D=$3 P=$4; H=$(dirname "$0")/keep.sh; O=${OUT:-/home/user/w/keep}
T2507_PRIME_KEEP=0 bash "$H" $S-off1 "$W" $D 1 $P; bash "$H" $S-A "$W" $D 4 $P; STOP=1 bash "$H" $S-C "$W" $D 2 $P
T2507_PRIME_KEEP=0 bash "$H" $S-Boff "$O/$S-C.db" $((D+2)) 2 $P; bash "$H" $S-Bon "$O/$S-C.db" $((D+2)) 2 $P; echo done > "$O/$S.all"
