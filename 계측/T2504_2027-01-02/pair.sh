#!/bin/bash
# [T2504] 첫 2분 짝 판 — bash pair.sh <첫 번호> <끝 번호> <이름=나무 폴더>…  : 번호마다 나무를 번갈아(홀수는 차례대로 · 짝수는 거꾸로) 한 판씩. 이미 끝난 판은 건너뜀 · CORES=0,1 이면 그 코어 둘에서만(느린 상자) · ORE_LATE=초
A=$1; B=$2; shift 2; mkdir -p /home/user/t2504
for i in $(seq $A $B); do L=("$@"); [ $((i%2)) = 0 ] && L=($(printf '%s\n' "$@" | tac)); for c in "${L[@]}"; do n=${c%%=*}; R=${c#*=}; O=/home/user/t2504/run-${P:-p}$n$i; [ -f $O/run.json ] && continue
 cd "$R"; JS=계측/T2504_2027-01-02/guest104q.js G=${G:-광산4,임업2,임업1} CAP=${CAP:-1.7} ${CORES:+taskset -c $CORES} bash 계측/T2504_2027-01-02/run.sh ${P:-p}$n$i ${W:-/home/user/w/win.db} ${DAY:-319} </dev/null > /home/user/w/${P:-p}$n$i.log 2>&1
 rm -f $O/*.db /home/user/t2312w/*-t2504${P:-p}$n$i.db*
done; done; echo 끝
