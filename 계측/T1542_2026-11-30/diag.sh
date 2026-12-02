#!/usr/bin/env bash
# === 계측/T1542_2026-11-30/diag.sh — 진단 판(T1542 할 일 1) · 계획 줄 `태그|시드|날|env…` · 탐침 scripts/lib-t1542-diag.js(+ T1528 몫 탐침)
#   env: ROOT · OUT · PLAN · JOBS(3)
set -u
ROOT="${ROOT:?}"; OUT="${OUT:?}"; PLAN="${PLAN:?}"; JOBS="${JOBS:-3}"
mkdir -p "$OUT/runs" "$OUT/tmp" "$OUT/route-cache"; touch "$OUT/done.txt"
one() {
  IFS='|' read -r tag s days envs <<< "$1"
  grep -q "^$tag " "$OUT/done.txt" && return 0
  local T="$OUT/tmp/$tag"; rm -rf "$T"; mkdir -p "$T"; local t0; t0=$(date +%s)
  ( cd "$ROOT" && env $envs TMPDIR="$T" T1542_DIAG="$OUT/runs" T1542_ARM="$tag" T1528_SHARE="$OUT/runs" T1528_ARM="$tag" T1502_FUNNEL="$OUT/runs" T1502_ARM="$tag" \
      NODE_OPTIONS="--max-old-space-size=${HEAP:-4096} --require $ROOT/scripts/lib-t1542-diag.js --require $ROOT/scripts/lib-t1528-share.js --require $ROOT/scripts/lib-act-funnel.js" \
      timeout 43200 node scripts/server-baseline-check.js --make "$OUT/runs/$tag.json" --days "$days" --seeds "$s" --par 1 --vclock \
      --route-cache "$OUT/route-cache" > "$OUT/runs/$tag.out" 2>&1 )
  local rc=$? dt=$(( $(date +%s) - t0 ))
  local lg; lg=$(ls "$T"/sbc-*/sbc-"$s".log 2>/dev/null | head -1); [ -n "$lg" ] && cp "$lg" "$OUT/runs/$tag.log"
  echo "$tag $rc $dt" >> "$OUT/done.txt"; rm -rf "$T"
}
export -f one; export OUT ROOT HEAP
grep -v '^\s*\(#\|$\)' "$PLAN" | xargs -P "$JOBS" -d '\n' -I{} bash -c 'one "$1"' _ {}
echo done >> "$OUT/done.txt"
