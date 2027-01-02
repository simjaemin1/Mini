#!/bin/bash
# [T2504] 두 나무를 한꺼번에 — 저마다 코어 둘만(느린 상자 흉내) · 번호마다 코어를 바꿔 앉힘. bash duo.sh <머리글자> <첫> <끝> <이름=나무> <이름=나무>
P=$1; A=$2; B=$3; X=$4; Y=$5; export P; D=$(cd "$(dirname "$0")" && pwd)
for i in $(seq $A $B); do [ $((i%2)) = 1 ] && c="0,1 2,3" || c="2,3 0,1"; set -- $c; CORES=$1 bash $D/pair.sh $i $i "$X" & CORES=$2 bash $D/pair.sh $i $i "$Y" & wait; done; echo 모두 끝
