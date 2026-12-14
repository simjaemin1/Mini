#!/bin/bash
set -eu
cd /workspace/Mini-T1531
export PATH=/workspace/scratch/node-v22.23.4-linux-x64/bin:$PATH
out=/workspace/Mini-T1531/계측/T1977_2026-12-14
while ! test -f "$out/sbc400-supervisor.exit"; do sleep 5; done
test "$(cat "$out/sbc400-supervisor.exit")" = 0
node -e "const assert=require('assert'),s=require('./계측/T1977_2026-12-14/400-summary.json');assert(!s.stopRequired,'step 2 STOP: do not run step 3');"
python3 "$out/archive400.py"
bash "$out/resume60.sh"
