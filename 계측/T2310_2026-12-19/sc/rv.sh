#!/bin/bash
# $1 시드 · $2 포트 띠 · $3 기준선 · $4 이름 · 나머지 = env(KEY=VAL …) — 견주기 판 + t2143 관찰기
S=$1; P=$2; BL=$3; N=$4; shift 4
cd /home/user/Mini
mkdir -p /tmp/t2310/obs-$N
export T2143_OUT=/tmp/t2310/obs-$N T577_PORT_BASE=$P
export NODE_OPTIONS="--require /home/user/Mini/계측/T2143_2026-12-12/t2143-hook.cjs"
env "$@" node scripts/server-baseline-check.js $BL --vclock --plan $S:400 > /tmp/t2310/$N.log 2>&1
echo "rc=$? DONE" >> /tmp/t2310/$N.log
