#!/bin/bash
# T2253 앞 · 뒤 판 하나: run.sh <이름> [ROOT] — 조각 끔 · 길 관찰 끔 · 정본 지문 훅 끔 · 같은 체크포인트
N=$1; R=${2:-/home/user/bg}
cd /home/user/bg
T2189_ROOT=$R T2189_MIN=110 T2189_KEEP=1 T2189_OWN=1 T2247_PROF=0 T2247_AFTER_MS=200000 node 계측/T2253_2026-12-14/live-guest.js /tmp/t2247/ck /tmp/t2253/$N 농촌19,광산6 농촌19,광산6 '{"T1627_NO_SIDE":"1"}' > /tmp/t2253/$N.out 2>&1
echo "rc=$? $(date -u +%T)" >> /tmp/t2253/$N.out
