#!/usr/bin/env bash
# === 탐침 무변 — 같은 판(어부 팔 · 시드 1020 · 30날)을 탐침 셋 붙임 · 뗌으로 돌려 runHash 를 견준다 ===
set -u; ROOT="${ROOT:?}"; OUT="${OUT:?}"; mkdir -p "$OUT"
ENVS="T1499_VCLOCK_WALK=1 T1502_ACT_FIX=1 T1528_BODY_FIRST=1 T312_FISH_ACT=1"
run() { local tag=$1 req=$2; mkdir -p "$OUT/tmp-$tag"; ( cd "$ROOT" && env $ENVS TMPDIR="$OUT/tmp-$tag" T1542_DIAG="$OUT" T1542_ARM=$tag T1528_SHARE="$OUT" T1528_ARM=$tag T1502_FUNNEL="$OUT" T1502_ARM=$tag \
  NODE_OPTIONS="--max-old-space-size=4096 $req" node scripts/server-baseline-check.js --make "$OUT/$tag.json" --days 30 --seeds 1020 --par 1 --vclock --route-cache "$OUT/rc-$tag" > "$OUT/$tag.out" 2>&1 ); echo "$tag $?" >> "$OUT/done.txt"; rm -rf "$OUT/tmp-$tag"; }
run on "--require $ROOT/scripts/lib-t1542-diag.js --require $ROOT/scripts/lib-t1528-share.js --require $ROOT/scripts/lib-act-funnel.js" &
run off "" &
wait; echo done >> "$OUT/done.txt"
