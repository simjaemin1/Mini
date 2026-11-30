#!/usr/bin/env bash
# 랩 농사 층 한 해 계측(① 열) — scripts/farm-metrics.js 그대로(제품 무변)
set -u
D="$(cd "$(dirname "$0")" && pwd)"; R="$(cd "$D/../.." && pwd)"
for s in 1020 7; do
  T="$D/tmp/lab$s"; rm -rf "$T"; mkdir -p "$T"
  ( cd "$R" && TMPDIR="$T" DB_PATH="$T/fm.db" LAB_SEEDCACHE="$D/lab/seeds.json" FARM_JSON="$D/lab/farm-$s.json" node scripts/farm-metrics.js 400 $s > "$D/lab/farm-$s.out" 2>&1 )
  echo "lab-$s $?" >> "$D/lab/done.txt"; rm -rf "$T"
done
