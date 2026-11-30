#!/usr/bin/env bash
# 랩 농사 층 한 해 계측 — scripts/t1539-lab.js (farm-metrics 사본 + 작물별 줄) · 시드 1020 7 42
set -u
D="$(cd "$(dirname "$0")" && pwd)"; R="$(cd "$D/../.." && pwd)"
mkdir -p "$D/lab"; touch "$D/lab/done.txt"
for s in 1020 7 42; do
  grep -q "^lab-$s " "$D/lab/done.txt" && continue
  T="$D/lab/tmp/lab$s"; rm -rf "$T"; mkdir -p "$T"
  ( cd "$R" && TMPDIR="$T" DB_PATH="$T/fm.db" LAB_SEEDCACHE="$D/lab/seeds.json" FARM_JSON="$D/lab/farm-$s.json" node scripts/t1539-lab.js 400 $s > "$D/lab/farm-$s.out" 2>&1 )
  echo "lab-$s $?" >> "$D/lab/done.txt"; rm -rf "$T"
done
