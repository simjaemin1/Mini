#!/bin/bash
# bash run-sim.sh <세계 db> <낼 폴더> <꼴,꼴> — 이웃 길 전부(둘로 나눔) · 그 밖의 갈래(마을 넷에 하나 · 세 자리씩) 나란히 네 판, 2분 안
D=$(cd "$(dirname "$0")" && pwd); mkdir -p "$2"; O=$(cd "$2" && pwd); rm -f "$O"/*.json; n=0
go() { KINDS=$1 PART=$2 RULES=$R SEC=${SEC:-45} NS=3 VN=${VN:-4} PORT=$((4100+n*10)) HOOK=../T2459_2026-12-30/turn-hook.js timeout 170 bash "$D/../T2422_2026-12-27/lotmap.sh" "$DB" "$O/$3.json" > "$O/$3.log" 2>&1 & n=$((n+1)); }
DB=$1; R=$3; SEC=999 go trip 0/2 trip0; SEC=999 go trip 1/2 trip1; go water,home,fish 0/1 near; go spot,vein,reed 0/1 spot; wait
grep -h "@@" "$O"/*.log; node "$D/tab.js" "$O"/*.json | tee "$O/표.txt"
