#!/usr/bin/env bash
# === 계측/T1538_2026-11-30/run.sh — T1538 판(T1522 run-main.sh 사본 · 관찰기 env 만 T1538 · 태그가 ctl 로 시작하면 관찰기 없이 돈다 = 끔 판 같음 대조) ===
#   계획 줄: `태그|시드|날|가상시계(1/0)|env…`   (env 칸에 VILLAGE_DAY_MS=1440000 이면 실제 시계 정본)
#   판 = `server-baseline-check.js --make <태그>.json --days N --seeds S --par 1 [--vclock] --route-cache` + 곁 관찰기들(REQS 공백 목록 · 읽기만).
#   한 번에 JOBS 개 · 판마다 제 TMPDIR · done.txt 에 "태그 rc 초" 한 줄(끝 표시 · 이어 돌리기: 있는 태그는 건너뜀).
#   env: ROOT · OUT · PLAN · REQS · JOBS(2) · CAP_SEC(43200) · HEAP(6144)
set -u
ROOT="${ROOT:?}"; OUT="${OUT:?}"; PLAN="${PLAN:?}"; JOBS="${JOBS:-2}"; CAP_SEC="${CAP_SEC:-43200}"
REQS="${REQS:?}"
RC="${RC:-$OUT/route-cache}"
mkdir -p "$OUT/runs" "$OUT/tmp" "$RC"; touch "$OUT/done.txt"
echo "start $(date -u +%FT%TZ) $(git -C "$ROOT" rev-parse --short HEAD) plan=$(basename "$PLAN") jobs=$JOBS" >> "$OUT/meta.txt"
one() {
  IFS='|' read -r tag s days vc envs <<< "$1"
  grep -q "^$tag " "$OUT/done.txt" && return 0
  local T="$OUT/tmp/$tag"; rm -rf "$T"; mkdir -p "$T"
  local arm="${tag%-$s}"; local t0; t0=$(date +%s); local VF=""; [ "$vc" = 1 ] && VF="--vclock"
  local RQ=""; case "$tag" in ctl*) ;; *) for f in $REQS; do RQ="$RQ --require $f"; done;; esac
  ( cd "$ROOT" && env $envs TMPDIR="$T" T1538_OBS="$OUT/runs" T1538_ARM="$arm" T1502_FUNNEL="$OUT/runs" T1502_ARM="$arm" \
      NODE_OPTIONS="--max-old-space-size=${HEAP:-6144}$RQ" \
      timeout "$CAP_SEC" node scripts/server-baseline-check.js --make "$OUT/runs/$tag.json" --days "$days" --seeds "$s" --par 1 $VF \
      --route-cache "$RC" > "$OUT/runs/$tag.out" 2>&1 )
  local rc=$? dt=$(( $(date +%s) - t0 ))
  if [ "$rc" = 124 ]; then for p in $(pgrep -x node); do grep -qz "^TMPDIR=$T\$" "/proc/$p/environ" 2>/dev/null && kill "$p"; done; fi
  local lg; lg=$(ls "$T"/sbc-*/sbc-"$s".log 2>/dev/null | head -1)
  [ -n "$lg" ] && cp "$lg" "$OUT/runs/$tag.log"
  echo "$tag $rc $dt" >> "$OUT/done.txt"
  rm -rf "$T"
}
export -f one; export OUT ROOT CAP_SEC HEAP RC REQS
grep -v '^\s*\(#\|$\)' "$PLAN" | xargs -P "$JOBS" -d '\n' -I{} bash -c 'one "$1"' _ {}
echo "done $(date -u +%FT%TZ) plan=$(basename "$PLAN")" >> "$OUT/meta.txt"
