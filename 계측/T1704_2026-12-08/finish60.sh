#!/bin/bash
set -eu
cd /workspace/Mini-T1531
export PATH=/workspace/scratch/node-v22.23.4-linux-x64/bin:$PATH
export T400_BUILD_ACT=0 VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1 VILLAGE_NPC_CAP=Infinity SBC_HOOK=1
export NODE_OPTIONS="--require /workspace/Mini-T1531/계측/T1704_2026-12-08/clear-observe.js --require /workspace/Mini-T1531/scripts/server-baseline-check.js"
export T1704_CLEAR_ONCE=0
python3 계측/T1704_2026-12-08/run-one.py off60 1790 -- node scripts/t1308-long-run.js 60 1020 --every 60 --dir /workspace/scratch/t1704/off60 --tag off
python3 계측/T1704_2026-12-08/archive-board.py off60
export T1704_CLEAR_ONCE=1
python3 계측/T1704_2026-12-08/run-one.py on60-warm 1790 -- node scripts/t1308-long-run.js 60 1020 --every 60 --dir /workspace/scratch/t1704/on60-warm --tag warm
python3 계측/T1704_2026-12-08/archive-board.py on60-warm
python3 계측/T1704_2026-12-08/run-one.py on60-cold 1790 -- node scripts/t1308-long-run.js 60 1020 --every 32 --dir /workspace/scratch/t1704/on60-cold --tag cold
python3 계측/T1704_2026-12-08/archive-board.py on60-cold
node 계측/T1704_2026-12-08/audit60.js
