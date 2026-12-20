#!/bin/bash
# $1 시드 · $2 포트 띠 — 전쟁 켬 평년값 정본 시드 하나 굽기 + t2143 관찰기
S=$1; P=$2
cd /home/user/Mini
mkdir -p /tmp/t2310/obs-$S
export T2143_OUT=/tmp/t2310/obs-$S T577_PORT_BASE=$P
export NODE_OPTIONS="--require /home/user/Mini/계측/T2143_2026-12-12/t2143-hook.cjs"
node scripts/server-baseline-check.js --make /tmp/t2310/wn-$S.json --days 400 --seeds $S --vclock > /tmp/t2310/mk-$S.log 2>&1
echo "rc=$? DONE" >> /tmp/t2310/mk-$S.log
