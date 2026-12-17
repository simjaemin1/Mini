#!/bin/bash
# run.sh <tag> <portbase> [env...] — 서버 기준선 판틀 1020 · 400날 · 가상 시계 + 관찰기 obs92
TAG=$1; PB=$2; shift 2; cd /home/user/Mini; s=$(date +%s)
env OBS92_ROOT=/home/user/Mini OBS92_OUT=/home/user/t1892/$TAG.json T577_PORT_BASE=$PB NODE_OPTIONS="--require /home/user/t1892/obs92.cjs" "$@" node scripts/server-baseline-check.js 계측/서버기준선_2026-12-08.json --vclock --plan 1020:400 > /home/user/t1892/$TAG.txt 2>&1
echo "done $? $(( $(date +%s)-s ))s $(grep -o '판 /tmp/sbc-[A-Za-z0-9]*' /home/user/t1892/$TAG.txt | head -1)" > /home/user/t1892/$TAG.done
