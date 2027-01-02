#!/bin/bash
# [T2506] 앞(끔) · 뒤(켬) 한 번에 — bash run06.sh <낼 폴더> <이름> <세계 db | none> <날>   (N= 조각 수)
D=$(cd "$(dirname "$0")" && pwd); O=$1; mkdir -p "$O"; N=${N:-4}
for ((i=0;i<N;i++)); do LOBBY0=$D/../../public/client/70-lobby.js node "$D/door06.js" "$3" "$4" "$O/$2.p$i.json" "$i/$N" > "$O/$2.p$i.log" 2>&1 & done; wait
node -e 'const fs=require("fs"),[o,...f]=process.argv.slice(1),L=f.map(x=>JSON.parse(fs.readFileSync(x)));const m=L[0];for(const q of L.slice(1))Object.assign(m.V,q.V);fs.writeFileSync(o+".json",JSON.stringify(m));for(const [i,t] of [[1,"끔"],[0,"켬"]]){const c={};for(const v of Object.values(m.V)){const q=v.picks[i],k=q.err?"err":q.pick?q.pick.kind:"null";c[k]=(c[k]||0)+1}console.log(t,Object.keys(m.V).length,JSON.stringify(c))}' "$O/$2" "$O/$2".p[0-9].json
