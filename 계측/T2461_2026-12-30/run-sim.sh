#!/bin/bash
# [T2461] T2459 run-sim.sh 에 교역로 데우기 · 넉넉한 시간 · 꼴마다 끝 못 닿은 길 줄 — bash run-sim.sh <세계 db> <낼 폴더> <꼴,꼴> · TRIP=1 이면 이웃 길만 넷으로 나눔(가장 빠름)
D=$(cd "$(dirname "$0")" && pwd); mkdir -p "$2"; O=$(cd "$2" && pwd); rm -f "$O"/*.json; n=0; B=${BASEPORT:-4100}
go() { KINDS=$1 PART=$2 RULES=$R SEC=${SEC:-45} NS=3 VN=${VN:-4} PORT=$((B+n*10)) TAIL=9999 HOOK=../T2461_2026-12-30/leg-hook.js bash "$D/map.sh" "$DB" "$O/$3.json" > "$O/$3.log" 2>&1 & n=$((n+1)); }
DB=$1; R=$3
if [ -n "$TRIP" ]; then for i in 0 1 2 3; do SEC=999 go trip $i/4 trip$i; done; else SEC=999 go trip 0/2 trip0; SEC=999 go trip 1/2 trip1; go water,home,fish 0/1 near; go spot,vein,reed 0/1 spot; fi; wait
node "$D/../T2459_2026-12-30/tab.js" "$O"/*.json | tee "$O/표.txt"
node -e "for(const f of process.argv.slice(1))for(const r of JSON.parse(require('fs').readFileSync(f)))if(r.kind==='trip'&&r.end!=='ok')console.log(r.rule,r.v,r.end,r.walk,r.at+'')" "$O"/trip*.json | sort | tee "$O/못닿은길.txt"
