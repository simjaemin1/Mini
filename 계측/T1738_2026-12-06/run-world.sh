#!/bin/bash
# T1738 ① 끔 세계 0 → 730(마디 0-250-500-730 · 끝 마디 730 → 731 은 체크포인트를 남기려는 하루) · 판 조건 = 서버기준선 11-18 cond · 가상 시계
set -eu
cd /home/user/bg
export VILLAGE_CARAVAN_MAX=0 T400_BUILD_ACT=0 T745_VCLOCK=1 SBC_HOOK=1
export T699_ROUTE_CACHE=/tmp/durango-route-cache
export T1738_OBS=/home/user/bcw/scripts/t1696-bronze-observe.cjs
export NODE_OPTIONS="--require /home/user/bg/scripts/server-baseline-check.js --require /home/user/bg/scripts/t1738-obs-wrap.cjs"
node scripts/t1308-long-run.js 731 1020 --cuts 250,500,730 --dir /tmp/t1738/W --tag w
