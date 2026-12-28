#!/bin/bash
# bash homems.sh <home|lot|spot> [자리 칸] — 셋으로 나눠 돌리고 표로
D=$(cd "$(dirname "$0")" && pwd); T=$(mktemp -d)
for i in 0 1 2; do node --experimental-sqlite --no-warnings "$D/homems.js" "$1" "${2:-120}" $i/3 > $T/$i & done; wait
node -e 'const L=[0,1,2].flatMap(i=>JSON.parse(require("fs").readFileSync(process.argv[1]+"/"+i)));const q=(k,p)=>{const s=L.map(r=>r[k]).sort((a,b)=>a-b);return +s[Math.min(s.length-1,Math.floor(s.length*p))].toFixed(2)};console.log(process.argv[2],"마을",L.length);for(const k of ["open","make","mkN","mkMax","tot","sl","mx","again"])console.log(k,"중앙",q(k,.5),"90%",q(k,.9),"최대",q(k,1));console.log("이은 지도까지 간 마을",L.filter(r=>r.far).length);console.log("답 없음",L.filter(r=>!r.ok).map(r=>r.v).join())' $T "$1"; rm -rf $T
