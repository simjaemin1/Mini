#!/bin/bash
set -eu
cd /workspace/Mini-T1531
export PATH=/workspace/scratch/node-v22.23.4-linux-x64/bin:$PATH
export T400_BUILD_ACT=0 VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1 VILLAGE_NPC_CAP=Infinity SBC_HOOK=1
export NODE_OPTIONS="--require /workspace/Mini-T1531/계측/T1639_2026-12-06/counts-hook.js --require /workspace/Mini-T1531/scripts/server-baseline-check.js"
out=/workspace/Mini-T1531/계측/T1639_2026-12-06
python3 "$out/run-one.py" postfix60-warm 1790 -- node scripts/t1308-long-run.js 60 1020 --every 60 --dir /workspace/scratch/t1639/postfix60-warm --tag warm
python3 "$out/run-one.py" postfix60-cold 1790 -- node scripts/t1308-long-run.js 60 1020 --cuts 32 --dir /workspace/scratch/t1639/postfix60-cold --tag cold
