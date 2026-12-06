#!/bin/bash
# T1736 — 서버 판 날 200 에서 멈춤 → 새 프로세스로 201 ~ 400 (판 조건 = 서버기준선_2026-11-18 의 cond · 가상 시계)
# A: t1308 한 부름(--cuts 200 · 마디 둘 = 프로세스 둘) · B: A 의 날 200 체크포인트를 다른 폴더로 떠서 --resume(다른 env 를 줄 자리)
set -eu
cd /home/user/bg
export VILLAGE_CARAVAN_MAX=0 T400_BUILD_ACT=0 T745_VCLOCK=1 SBC_HOOK=1
export T699_ROUTE_CACHE=/tmp/durango-route-cache
export NODE_OPTIONS="--require /home/user/bg/scripts/server-baseline-check.js"
node scripts/t1308-long-run.js 400 1020 --cuts 200 --dir /tmp/t1736/A --tag a
