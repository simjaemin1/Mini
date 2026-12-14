#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
node -e 'if(process.versions.node.split(".")[0]!=="22")throw Error("Node 22 required")'
arm=${1:?arm a, b, c or a-clean}
out=${2:?absolute output directory}
days=${3:-200}
case "$out" in /*) ;; *) exit 2 ;; esac
mkdir "$out"
unset T1929_FAMINE_MF T1545_JOB_SCALE T1152_MARKET T1152_ONLY T1152_POOL T1897_OUT
export VILLAGE_CARAVAN_MAX=60
flags='VILLAGE_NPC_CAP=Infinity,T1331_BEAST_SCALE=5000,T1243_FARM_ON=1,T1316_BODY_CLOCK=1,T1316_SUBSTEP=1,T1326_HUNT_CLOCK=1,T1351_MINE_CLOCK=1,T1195_HUNT_REAL=1,T1331_BEAST_BODY=1,T1393_HUNT_CHASE=1,T1432_NPC_DEATH=1'
case "$arm" in
  a|a-clean) flags+=',T1929_FAMINE_MF=0' ;;
  b) flags+=',T1929_FAMINE_MF=0,T1545_JOB_SCALE=1,T1152_MARKET=1,T1152_ONLY=cal,T1152_POOL=1' ;;
  c) ;;
  *) exit 2 ;;
esac
export NODE_OPTIONS='--max-old-space-size=4096'
if [[ "$arm" != a-clean ]]; then
  export T1897_OUT="$out"
  NODE_OPTIONS+=" --require $PWD/scripts/t1897-probe.js"
fi
timeout --signal=KILL 1800 node scripts/t1331-run.js "$out" "$arm" hanbando 1020 "$days" --env "$flags"
node - "$out" "$arm" "$days" <<'NODE'
const fs = require('node:fs');
const path = require('node:path');
const [directory, arm, days] = process.argv.slice(2);
const read = (extension) => JSON.parse(fs.readFileSync(path.join(directory, arm + extension), 'utf8'));
const done = read('.done');
const result = read('.json');
if (done.code !== 0 || result.days !== Number(days) || result.rows.length !== Number(days) || result.villages !== 51) {
  throw Error(JSON.stringify({ done, days: result.days, rows: result.rows.length, villages: result.villages }));
}
NODE
