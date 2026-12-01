#!/usr/bin/env bash
# === scripts/t1543-mkday24.sh — **하루 24분(제품 기본)** 새 세계를 가상 시계로 DST 날까지 만들어 저장본 `save/d24m<DST>` 으로 남긴다(`t1308-long-run`) [T1543 · 계측 카드] ===
# (@regress 없음 — 러너 밖 · 판 도구)  쓰는 법: [RAW=/var/tmp/t1543w] bash scripts/t1543-mkday24.sh <DST 날>   끝 표시 = save/d24m<DST>/ck/READY
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT" || exit 2
RAW="${RAW:-/var/tmp/t1543w}"; DST="$1"; NAME="24m$DST"
[ -e "$RAW/save/d$NAME/ck/READY" ] && { echo skip; exit 0; }
D="$RAW/mk/gen-$NAME"; rm -rf "$D"; mkdir -p "$D"
env VILLAGE_DAY_MS=1440000 T745_VCLOCK=1 T1543_EAR="$D/ear" NODE_OPTIONS="--max-old-space-size=6144 --require $ROOT/scripts/t1543-ear.js" \
  timeout 40m node scripts/t1308-long-run.js $((DST + 1)) 1 --cuts $DST --dir "$D" --tag t1543 > "$D/run.log" 2>&1
rc=$?
if [ -e "$D/ck/stop-$DST.json" ]; then
  rm -rf "$RAW/save/d$NAME.tmp"; mkdir -p "$RAW/save/d$NAME.tmp/ck"; cp -a "$D/ck/." "$RAW/save/d$NAME.tmp/ck/"
  rm -rf "$RAW/save/d$NAME"; mv "$RAW/save/d$NAME.tmp" "$RAW/save/d$NAME"; touch "$RAW/save/d$NAME/ck/READY"
  echo "- $(date +%H:%M) save d$NAME READY (24분 하루 가상 시계)" >> "$RAW/STATE.md"
fi
echo "EXIT $rc" > "$RAW/mk/gen-$NAME.done"
