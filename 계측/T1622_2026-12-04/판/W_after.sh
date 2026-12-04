#!/bin/sh
# T1622 — 전쟁 판은 혼자 돈다(캐러밴과 같이 돌면 cgroup OOM — 12:10 날 90 에 죽음). BL.done(기준선 판) 을 기다렸다가 띄운다.
cd "$(dirname "$0")"
while [ ! -f ../BL.done ]; do sleep 60; done
node chain.js W.json 1 > W.chain.out 2>&1; touch W.done
