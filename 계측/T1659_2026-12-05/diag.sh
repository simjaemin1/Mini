#!/usr/bin/env bash
# === 계측/T1659_2026-12-05/diag.sh — T1659 판(T1610 diag.sh + 먹은 것 탐침 lib-t1659-eat)(T1567 diag.sh 꼴 · 어장 흐름 탐침 lib-t1581-probe 를 ★맨 앞에 건다: 다른 탐침이 먼저 economy-sim 을 부르면 fishing.js 가 스니펫 없이 올라온다) · 계획 줄 `태그|시드|날|env…`
#   env: ROOT · OUT · PLAN · JOBS(3)
set -u
ROOT="${ROOT:?}"; OUT="${OUT:?}"; PLAN="${PLAN:?}"; JOBS="${JOBS:-3}"
mkdir -p "$OUT/runs" "$OUT/tmp" "$OUT/route-cache"; touch "$OUT/done.txt"
one() {
  IFS='|' read -r tag s days envs <<< "$1"
  grep -q "^$tag " "$OUT/done.txt" && return 0
  local T="$OUT/tmp/$tag"; rm -rf "$T"; mkdir -p "$T"; local t0; t0=$(date +%s)
  ( cd "$ROOT" && env $envs TMPDIR="$T" T1542_DIAG="$OUT/runs" T1542_ARM="$tag" T1528_SHARE="$OUT/runs" T1528_ARM="$tag" T1502_FUNNEL="$OUT/runs" T1502_ARM="$tag" T1567_PROBE="$OUT/runs" T1567_ARM="$tag" T1581_PROBE="$OUT/runs" T1581_ARM="$tag" T1610_PROBE="$OUT/runs" T1610_ARM="$tag" T1659_PROBE="$OUT/runs" T1659_ARM="$tag" \
      NODE_OPTIONS="--max-old-space-size=${HEAP:-4096} --require $ROOT/scripts/lib-t1581-probe.js --require $ROOT/scripts/lib-t1610-probe.js --require $ROOT/scripts/lib-t1659-eat.js --require $ROOT/scripts/lib-t1542-diag.js --require $ROOT/scripts/lib-t1528-share.js --require $ROOT/scripts/lib-act-funnel.js --require $ROOT/scripts/lib-t1567-probe.js" \
      timeout 43200 node scripts/server-baseline-check.js --make "$OUT/runs/$tag.json" --days "$days" --seeds "$s" --par 1 --vclock \
      --route-cache "$OUT/route-cache" > "$OUT/runs/$tag.out" 2>&1 )
  local rc=$? dt=$(( $(date +%s) - t0 ))
  local lg; lg=$(ls "$T"/sbc-*/sbc-"$s".log 2>/dev/null | head -1); [ -n "$lg" ] && cp "$lg" "$OUT/runs/$tag.log"
  echo "$tag $rc $dt" >> "$OUT/done.txt"; rm -rf "$T"
}
export -f one; export OUT ROOT HEAP
grep -v '^\s*\(#\|$\)' "$PLAN" | xargs -P "$JOBS" -d '\n' -I{} bash -c 'one "$1"' _ {}
echo done >> "$OUT/done.txt"
