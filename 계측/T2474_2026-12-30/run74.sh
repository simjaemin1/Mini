#!/bin/bash
# [T2474] 온 마을 첫 부탁 앞뒤 — bash run74.sh <낼 폴더> <앞 70-lobby.js> <이름> <세계 db | none> <날>  (넷으로 나눔 · N=)
D=$(cd "$(dirname "$0")" && pwd); O=$1; mkdir -p "$O"; N=${N:-4}
for ((i=0;i<N;i++)); do LOBBY0=$2 node "$D/first74.js" "$4" "$5" "$O/$3.p$i.json" "$i/$N" > "$O/$3.p$i.log" 2>&1 & done; wait
node -e 'const fs=require("fs"),[o,...f]=process.argv.slice(1),L=f.map(x=>JSON.parse(fs.readFileSync(x)));const m=L[0];for(const q of L.slice(1))Object.assign(m.V,q.V);fs.writeFileSync(o+".json",JSON.stringify(m));for(const [i,t] of [[1,"앞"],[0,"뒤"]]){const c={};for(const v of Object.values(m.V)){const q=v.picks[i],k=q.err?"err":q.pick?q.pick.kind:"null";c[k]=(c[k]||0)+1}console.log(t,Object.keys(m.V).length,JSON.stringify(c))}' "$O/$3" "$O/$3".p[0-9].json && rm "$O/$3".p[0-9].json
