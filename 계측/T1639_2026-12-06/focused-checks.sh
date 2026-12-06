#!/bin/bash
set -eu
cd /workspace/Mini-T1531
export PATH=/workspace/scratch/node-v22.23.4-linux-x64/bin:$PATH
out=계측/T1639_2026-12-06
for name in test-body-fields test-coll-grid test-deforest-game test-econ-fieldyield test-hp-src test-lon-day; do
  node "scripts/$name.js" > "$out/$name.log" 2>&1
done
printf '6/6 focused checks passed\n' > "$out/focused.done"
