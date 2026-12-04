#!/bin/bash
set -u
cd /workspace/Mini-T1531 || exit 2
export PATH=/workspace/scratch/node-v22.23.4-linux-x64/bin:$PATH
src=$1; dest=$2; tag=$3; days=${4:-66}
node 계측/T1608_2026-12-04/prepare-branch.js "$src" "$dest" "$tag" - 45,60 "$days" || exit $?
node - "$dest" <<'JS'
const fs=require('fs'),path=require('path'),d=process.argv[2],f=path.join(d,'progress.json'),p=JSON.parse(fs.readFileSync(f));p.env.NODE_OPTIONS+=' -r '+path.resolve('계측/T1608_2026-12-04/zone-phase-probe.js');fs.writeFileSync(f,JSON.stringify(p,null,1));
JS
date -u +%FT%TZ > "$dest/branch.started"
timeout -k 5 1790 node scripts/t1308-long-run.js --resume "$dest" > "$dest/runner.out" 2>&1
rc=$?; printf 'rc=%s\n' "$rc" > "$dest/branch.done"; date -u +%FT%TZ >> "$dest/branch.done"
