#!/bin/bash
cd /workspace/Mini-T1531 || exit 2
export PATH=/workspace/scratch/node-v22.23.4-linux-x64/bin:$PATH
out=$PWD/계측/T1621_2026-12-04
T1621_POP_OUT="$out/after3-pop.json" NODE_OPTIONS="--require $out/pop-hook.js" timeout -k 5 300 node scripts/server-baseline-check.js 계측/T1608_2026-12-04/PROPOSED-pop-current.json --vclock --plan 1020:3 > "$out/after3.log" 2>&1
printf '%s\n' "$?" > "$out/after3.done"
