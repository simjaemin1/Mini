#!/usr/bin/env bash
# === scripts/t1578-run.sh — T1578 한 판: 새 세계를 시드 · N날 가상 시계로 돌리며 t1578-probe 로 틱 · routePts · pairSync 를 잰다 [계측 카드] ===
# (@regress 없음 — 러너 밖 · 판 도구 · 제품 무변)  쓰는 법: [RAW=/var/tmp/t1578a] bash scripts/t1578-run.sh <시드> <날>   끝 표시 = $RAW/done/s<시드>.done ("<종료코드> <초>")
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT" || exit 2
RAW="${RAW:-/var/tmp/t1578a}"; seed="$1"; days="$2"
D="$RAW/run/s$seed"; mkdir -p "$RAW/done" "$RAW/raw"; rm -rf "$D" "$RAW/done/s$seed.done"; mkdir -p "$D"
rm -f "$RAW/raw/s$seed".*.jsonl
t0=$(date +%s)
env VILLAGE_DAY_MS=60000 T745_VCLOCK=1 T1578_EAR="$RAW/raw/s$seed" NODE_OPTIONS="--max-old-space-size=6144 --require $ROOT/scripts/t1578-probe.js" \
  timeout --kill-after=60 150m node scripts/t1308-long-run.js "$days" "$seed" --every 10 --dir "$D" --tag t1578 > "$D/run.log" 2>&1
rc=$?
echo "$rc $(( $(date +%s) - t0 ))" > "$RAW/done/s$seed.done"
