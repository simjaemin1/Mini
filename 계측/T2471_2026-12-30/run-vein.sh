#!/bin/bash
# [T2471] 온 마을 광맥 안내 — bash run-vein.sh <세계 db> <낼 앞머리> [N=4 갈래] · env BACK=0 · ITEM · NS · TRACE · ONLY 는 vein-hook.js 로
D=$(cd "$(dirname "$0")" && pwd); N=${N:-4}; B=${BASEPORT:-4400}
for ((i=0;i<N;i++)); do KINDS=vein PART=$i/$N RULES=on SEC=999 NS=${NS:-3} VN=1 PORT=$((B+i*10)) TAIL=9999 TRACE=${TRACE:-14} HOOK=../T2471_2026-12-30/vein-hook.js bash "$D/../T2461_2026-12-30/map.sh" "$1" "$2$i.json" > "$2$i.log" 2>&1 & done; wait
node -e 'const fs=require("fs"),L=process.argv.slice(1).flatMap(f=>JSON.parse(fs.readFileSync(f))),T={};for(const r of L){T[r.end]=(T[r.end]||0)+1;if(!["ok","none"].includes(r.end))console.log(r.v,r.end,r.walk,r.at+"","마을길 칸",r.home||0)}console.log(JSON.stringify(T),"걸음 합",L.filter(r=>r.end==="ok").reduce((a,r)=>a+r.walk,0),"먼저 마을로",L.filter(r=>r.home).length)' "$2"[0-9].json
