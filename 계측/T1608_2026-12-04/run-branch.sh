#!/bin/bash
set -u
cd /workspace/Mini-T1531 || exit 2
export PATH=/workspace/scratch/node-v22.23.4-linux-x64/bin:$PATH
src=$1; dest=$2; tag=$3; rule=$4; cuts=${5:-45,60}; days=${6:-66}
node 계측/T1608_2026-12-04/prepare-branch.js "$src" "$dest" "$tag" "$rule" "$cuts" "$days" || exit $?
date -u +%FT%TZ > "$dest/branch.started"
timeout -k 5 1790 node scripts/t1308-long-run.js --resume "$dest" > "$dest/runner.out" 2>&1
process_rc=$?; rc=$process_rc
if [ "$rule" != "-" ] && [ "$rc" = 0 ]; then node 계측/T1608_2026-12-04/assert-cut.js "$dest" "$rule" >> "$dest/runner.out" 2>&1; rc=$?; fi
printf 'process_rc=%s\nrc=%s\n' "$process_rc" "$rc" > "$dest/branch.done"; date -u +%FT%TZ >> "$dest/branch.done"
exit "$rc"
