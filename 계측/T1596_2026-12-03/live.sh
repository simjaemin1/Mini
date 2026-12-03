#!/usr/bin/env bash
# === 계측/T1596_2026-12-03/live.sh — 라이브 꼴 판(실시계 · 하루 24분 · --body-day · --vclock 없음) · 끔 ↔ 켬 · 시한 TERM ===
#   env: ROOT · OUT · SECS(3720) · 팔 둘 동시. 기초 env 는 판과 같되 T1499_VCLOCK_WALK(가상 시계 걷기)는 뺀다.
set -u
ROOT="${ROOT:?}"; OUT="${OUT:?}"; SECS="${SECS:-3720}"; mkdir -p "$OUT/live" "$OUT/livetmp"
B="T1502_ACT_FIX=1 T1528_BODY_FIRST=1 T312_FISH_ACT=1"
run() { local tag="$1"; shift; local T="$OUT/livetmp/$tag"; rm -rf "$T"; mkdir -p "$T"
  ( cd "$ROOT" && env $B "$@" TMPDIR="$T" T1596_LIVE="$OUT/live" T1596_ARM="$tag" T1581_PROBE="$OUT/live" T1581_ARM="$tag" \
      NODE_OPTIONS="--max-old-space-size=3072 --require $ROOT/scripts/lib-t1581-probe.js --require $ROOT/scripts/lib-t1596-live.js" \
      timeout -s TERM "$SECS" node scripts/server-baseline-check.js --make "$OUT/live/$tag.json" --days 3 --seeds 1020 --par 1 --body-day > "$OUT/live/$tag.out" 2>&1 ); echo "$tag $? $(date +%s)" >> "$OUT/live/done.txt"; }
run live-off X=0 &
run live-on T1596_FISH_DAY=1 &
wait
