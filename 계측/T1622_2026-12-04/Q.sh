#!/bin/sh
# T1622 큐 — 캐러밴 판(B.done)이 끝나면 상성 → 쫓음 → 봇2 차례로. 끝나면 Q.done. (전쟁 판 W 는 따로 돈다)
cd "$(dirname "$0")" || exit 1
while [ ! -f 판/B.done ]; do sleep 60; done
node 상성.js 32 1020,7,42 > 상성.out 2>&1
node 쫓음.js 16 1020,7,42 > 쫓음.out 2>&1
node 봇2.js 100 1020,7,42 > 봇2.out 2>&1
touch Q.done
