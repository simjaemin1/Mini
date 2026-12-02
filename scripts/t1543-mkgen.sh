#!/usr/bin/env bash
# === scripts/t1543-mkgen.sh — 있는 저장본(날 SRC)에서 가상 시계로 DST 날까지 더 돌려 새 저장본을 만든다(`t1308-long-run --resume`) [T1543 · 계측 카드] ===
# (@regress 없음 — 러너 밖 · 판 도구)  쓰는 법: [RAW=/var/tmp/t1543w] bash scripts/t1543-mkgen.sh <SRC 날> <DST 날>   끝 표시 = save/d<DST>/ck/READY
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT" || exit 2
RAW="${RAW:-/var/tmp/t1543w}"; SRC="$1"; DST="$2"
[ -e "$RAW/save/d$DST/ck/READY" ] && { echo "skip $DST"; exit 0; }
D="$RAW/mk/gen-$DST"; rm -rf "$D"; mkdir -p "$D/ck"
cp -a "$RAW/save/d$SRC/ck/." "$D/ck/"; rm -f "$D/ck/READY"
node -e "
const fs=require('fs');
const P={v:1,tag:'t1543',seed:1,days:$DST+1,every:10,dir:'$D',ck:$SRC,segs:[],done:false,started:new Date().toISOString(),tries:0,cuts:[$DST],
  env:{NODE_OPTIONS:'--max-old-space-size=6144 --require $ROOT/scripts/t1543-ear.js',VILLAGE_DAY_MS:'60000',T745_VCLOCK:'1',T1543_EAR:'$D/ear'}};
fs.writeFileSync('$D/progress.json',JSON.stringify(P,null,1));"
timeout 40m node scripts/t1308-long-run.js --resume "$D" > "$D/run.log" 2>&1
rc=$?
if [ -e "$D/ck/stop-$DST.json" ]; then
  rm -rf "$RAW/save/d$DST.tmp"; mkdir -p "$RAW/save/d$DST.tmp/ck"; cp -a "$D/ck/." "$RAW/save/d$DST.tmp/ck/"
  rm -rf "$RAW/save/d$DST"; mv "$RAW/save/d$DST.tmp" "$RAW/save/d$DST"; touch "$RAW/save/d$DST/ck/READY"
  echo "- $(date +%H:%M) save d$DST READY (mkgen from d$SRC)" >> "$RAW/STATE.md"
fi
echo "EXIT $rc" > "$RAW/mk/gen-$DST.done"
