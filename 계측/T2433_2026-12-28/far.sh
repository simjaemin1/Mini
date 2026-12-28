#!/bin/bash
# [T2433] 한 철 표 — bash far.sh <이름> <세계 db | none> <낼 폴더> [나눌 몫 3] : 마을을 몫으로 나눠 나란히
D=$(cd "$(dirname "$0")" && pwd); O=$(mkdir -p "$3"; cd "$3"; pwd); n=${4:-3}
for i in $(seq 0 $((n-1))); do NODE_OPTIONS=--max-old-space-size=3500 HOOK=../T2433_2026-12-28/far-hook.js PART=$i/$n PORT=$((${P0:-4100}+i*4)) bash "$D/../T2422_2026-12-27/lotmap.sh" "$2" "$O/$1-$i.json" > "$O/$1-$i.log" 2>&1 & done; wait
node -e 'const fs=require("fs"),[,o,n,k]=process.argv,L=[];for(let i=0;i<+k;i++)L.push(...JSON.parse(fs.readFileSync(`${o}/${n}-${i}.json`)));fs.writeFileSync(`${o}/${n}.json`,JSON.stringify(L));console.log(n,L.length)' "$O" "$1" "$n"; tail -qn1 "$O/$1"-?.log
