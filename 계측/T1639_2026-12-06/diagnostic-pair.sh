#!/bin/bash
set -eu
cd /workspace/Mini-T1531
export PATH=/workspace/scratch/node-v22.23.4-linux-x64/bin:$PATH
export T400_BUILD_ACT=0 VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1
export NODE_OPTIONS="--require /workspace/Mini-T1531/계측/T1639_2026-12-06/dry-trace.js"
out=/workspace/Mini-T1531/계측/T1639_2026-12-06
python3 "$out/run-one.py" diagnostic-warm 1790 -- node scripts/t1308-long-run.js 35 1020 --every 35 --dir /workspace/scratch/t1639/warm --tag warm
python3 "$out/run-one.py" diagnostic-cold 1790 -- node scripts/t1308-long-run.js 35 1020 --cuts 32 --dir /workspace/scratch/t1639/cold --tag cold
