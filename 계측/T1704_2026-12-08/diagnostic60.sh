#!/bin/bash
set -eu
cd /workspace/Mini-T1531
export PATH=/workspace/scratch/node-v22.23.4-linux-x64/bin:$PATH
export T400_BUILD_ACT=0 VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1 VILLAGE_NPC_CAP=Infinity SBC_HOOK=1
export NODE_OPTIONS="--require /workspace/Mini-T1531/계측/T1704_2026-12-08/clear-observe.js --require /workspace/Mini-T1531/scripts/server-baseline-check.js"
python3 계측/T1704_2026-12-08/run-one.py before60 1790 -- node scripts/t1308-long-run.js 60 1020 --every 60 --dir /workspace/scratch/t1704/before60 --tag before
