#!/bin/bash
# T2357 — bash body.sh <이름> <날> [덧 env …]  · 몸이 다 서는 새 세계(하루 24분 · 몸 무제한 · 가상 시계 · 시드 1020 · T2334 live 꼴). 끊기면 `node scripts/t1308-long-run.js --resume <폴더>/run`
n=$1; d=$2; shift 2; H=$(cd "$(dirname "$0")" && pwd); R=$(cd "$H/../.." && pwd); W=${T2357_WORK:-/home/user/t2357}/$n
mkdir -p "$(dirname "$W")"; mkdir "$W" "$W/tmp" || exit 9
cd "$R"; env "$@" TMPDIR="$W/tmp" T2357_OUT="$W/obs" NODE_OPTIONS="--require $H/obs57.cjs" T577_BODY=1 VILLAGE_DAY_MS=1440000 VILLAGE_NPC_CAP=Infinity VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1 \
  node scripts/t1308-long-run.js $d 1020 --cuts 10,20 --dir "$W/run" --tag "$n" > "$W/out.txt" 2>&1
echo "rc=$?" >> "$W/out.txt"; touch "$W/done"
