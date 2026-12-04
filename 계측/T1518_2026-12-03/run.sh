#!/usr/bin/env bash
# === 계측/T1518_2026-12-03/run.sh (덧붙임 둘 · 12-03) — T1518 판: 끔 / 켬 × 400날 × 3시드 × 팔 셋(벌목 그대로 · 몸 먼저 · 판 자 걸음 위) ===
#   판 하나 = 계획 줄 하나 `태그|시드|날|env…`
#     = `server-baseline-check.js --make <태그>.json --days <날> --seeds <시드> --par 1 --vclock`(서버 기준선 판 조건 그대로) + 곁 관찰기 `t1518-observe.js`.
#   한 번에 JOBS 개 · 판마다 제 TMPDIR · done.txt 에 "태그 rc 초" 한 줄 = 끝 표시(이어 돌리기 — 있는 태그는 건너뛴다) · 다 끝나면 meta.txt 에 done 줄.
#   env: ROOT · OUT · PLAN · JOBS(3) · CAP_SEC(43200) · HEAP(6144)
set -u
ROOT="${ROOT:?}"; OUT="${OUT:?}"; PLAN="${PLAN:?}"; JOBS="${JOBS:-3}"; CAP_SEC="${CAP_SEC:-43200}"
HERE="$(cd "$(dirname "$0")" && pwd)"
RC="${RC:-$OUT/route-cache}"
mkdir -p "$OUT/runs" "$OUT/tmp" "$RC"
touch "$OUT/done.txt"
echo "start $(date -u +%FT%TZ) $(git -C "$ROOT" rev-parse --short HEAD) plan=$(basename "$PLAN") jobs=$JOBS" >> "$OUT/meta.txt"
one() {
  IFS='|' read -r tag s days envs <<< "$1"
  grep -q "^$tag " "$OUT/done.txt" && return 0
  local T="$OUT/tmp/$tag"; rm -rf "$T"; mkdir -p "$T"
  local t0; t0=$(date +%s)
  ( cd "$ROOT" && env $envs TMPDIR="$T" T1518_OBS="$OUT/runs" T1518_ARM="${tag%-*}" \
      NODE_OPTIONS="--max-old-space-size=${HEAP:-6144} --require $HERE/t1518-observe.js" \
      timeout "$CAP_SEC" node scripts/server-baseline-check.js --make "$OUT/runs/$tag.json" --days "$days" --seeds "$s" --par 1 --vclock \
      --route-cache "$RC" > "$OUT/runs/$tag.out" 2>&1 )
  local rc=$? dt=$(( $(date +%s) - t0 ))
  echo "$tag $rc $dt" >> "$OUT/done.txt"
  rm -rf "$T"
}
export -f one; export OUT ROOT CAP_SEC HERE HEAP RC
grep -v '^\s*\(#\|$\)' "$PLAN" | xargs -P "$JOBS" -d '\n' -I{} bash -c 'one "$1"' _ {}
echo "done $(date -u +%FT%TZ) plan=$(basename "$PLAN")" >> "$OUT/meta.txt"
