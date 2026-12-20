#!/bin/bash
# T2301 판 하나: run.sh <이름> [ROOT] [추가 env JSON] — 날 364 체크포인트 · 손님 농촌19 · 정본 지문 훅 끔(T1627_NO_SIDE) · CPU 조각 5분(T2247_PROF_SEG_MS) · 길 관찰 T2253_PATH(밖에서)
N=$1; R=${2:-/home/user/Mini}; X=${3:-'{"T1627_NO_SIDE":"1"}'}
mkdir -p /tmp/t2301; rm -f /tmp/t2301/$N.out
cd $R
T2247_PROF_SEG_MS=${T2247_PROF_SEG_MS:-300000} T2189_ROOT=$R T2189_MIN=${T2189_MIN:-80} T2189_KEEP=1 T2189_OWN=1 T2247_AFTER_MS=90000 node 계측/T2301_2026-12-18/live-guest.js /tmp/t2301/ck /tmp/t2301/$N 농촌19 농촌19,광산6,농촌18 "$X" > /tmp/t2301/$N.out 2>&1
echo "rc=$? $(date -u +%T) DONE" >> /tmp/t2301/$N.out
