#!/bin/bash
# run.sh <tag> [env...] — 서버 기준선 판틀 1020 · 400날 · 가상 시계 + 관찰기
TAG=$1; shift; cd /home/user/Mini; s=$(date +%s)
env OBS70_ROOT=/home/user/Mini OBS70_OUT=/tmp/t1870/$TAG.json NODE_OPTIONS="--require /tmp/t1870/obs.cjs" "$@" node scripts/server-baseline-check.js 계측/서버기준선_2026-11-18.json --vclock --plan 1020:400 > /tmp/t1870/$TAG.txt 2>&1
echo "done $? $(( $(date +%s)-s ))s $(grep -o '판 /tmp/sbc-[A-Za-z0-9]*' /tmp/t1870/$TAG.txt | head -1)" > /tmp/t1870/$TAG.done
