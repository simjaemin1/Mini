#!/bin/bash
# T2357 — bash run.sh <이름> <날> [덧 env …]  · 정본 조건 판(시드 1020 · 가상 시계)을 관찰기와 함께. 견줌 줄은 <이름>/out.txt(손잡이 끈 판은 갈려야 맞다)
#   같은 이름의 판 폴더가 있으면 멈춘다(덮거나 지우지 않는다).
n=$1; d=$2; shift 2; H=$(cd "$(dirname "$0")" && pwd); R=$(cd "$H/../.." && pwd); W=${T2357_WORK:-/home/user/t2357}/$n
mkdir -p "$(dirname "$W")"; mkdir "$W" "$W/tmp" || exit 9
cd "$R"; env "$@" TMPDIR="$W/tmp" T2357_OUT="$W/obs" NODE_OPTIONS="--require $H/obs57.cjs" T577_PORT_BASE=$((41000 + RANDOM % 20 * 1000)) \
  node scripts/server-baseline-check.js 계측/서버기준선_2026-12-19_warnormals.json --seeds 1020 --days $d --vclock --par 1 > "$W/out.txt" 2>&1
echo "rc=$?" >> "$W/out.txt"; touch "$W/done"
