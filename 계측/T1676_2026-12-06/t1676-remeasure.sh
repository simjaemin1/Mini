#!/bin/sh
# 덧붙임 하나: 잰 h*(판 ⓑ 마을별 가운데)와 ⓑ 어부 수(끝 20날)로 1걸음 표를 다시 — node t1676-sim · 서버 판 0
# 사용: sh t1676-remeasure.sh <eat-b-1020.json> <out 폴더>
D=$(dirname "$0"); W=$D/../T1659_2026-12-05/water.json; EB=$1; S=$2; mkdir -p $S
node $D/t1676-hstar.js $EB $S/hstar.json > $S/hstar.txt
OPT=$(node -e "
const h=require('$S/hstar.json'),e=require('$EB');const hs={},fb={};
for(const r of h.rows) if(r.med!=null) hs[r.v]=r.med;
for(const [n,V] of Object.entries(e.vil)){const f=(V.fisher||[]).slice(-20).filter(x=>x!=null);if(f.length) fb[n]=f.reduce((a,b)=>a+b,0)/f.length;}
console.log(JSON.stringify({hStarBy:hs,fisherBy:fb,years:60}))")
node $D/t1676-sim.js $W $EB $S/meas.json "$OPT"
