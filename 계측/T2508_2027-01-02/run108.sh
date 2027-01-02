#!/bin/bash
# [T2508] 네 철 온 마을 앞뒤 — 철마다 조각 넷을 코어 셋으로. OUTD=폴더 · MAPS=지도 폴더 · BEFORE=앞 70-lobby.js · THIN=쪽 수 · PN=조각 수
cd "$(dirname "$0")/../.."; : "${OUTD:?}" "${MAPS:?}" "${BEFORE:?}"; mkdir -p "$OUTD"; export THIN=${THIN:-1} PN=${PN:-12} OUTD MAPS BEFORE
for p in $(seq 0 $((PN - 1))); do for s in winter:겨울 autumn:가을 spring:봄 summer:여름; do echo "$s:$p"; done; done | xargs -P "${P:-4}" -I{} bash -c 'IFS=: read e k p <<< "{}"; [ -s "$OUTD/$k-$p.txt" ] || PART=$p/$PN OUT=$OUTD/$k-$p.txt node 계측/T2508_2027-01-02/lot108.js $MAPS/$e.json $k 앞=$BEFORE 뒤=${AFTER:-public/client/70-lobby.js} > $OUTD/$k-$p.log 2>&1'
