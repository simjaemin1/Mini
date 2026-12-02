#!/usr/bin/env bash
# === scripts/t1543-evt.sh — 저장본에서 가상 시계로 N 날 더 돌며 틱 귀(`t1526-probe.js`) + 길 찾기 귀를 단다 — 다리 · 마을 사라짐 날의 틱을 보려고 [T1543 · 계측 카드] ===
# (@regress 없음 — 러너 밖 · 판 도구)  쓰는 법: [RAW=/var/tmp/t1543w] bash scripts/t1543-evt.sh <SRC 날> <N>   자료 = $RAW/mk/evt-<SRC>/ (끝 표시 = $RAW/mk/evt-<SRC>.done)
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT" || exit 2
RAW="${RAW:-/var/tmp/t1543w}"; SRC="$1"; N="$2"; DST=$((SRC + N))
[ -e "$RAW/mk/evt-$SRC.done" ] && { echo "skip"; exit 0; }
D="$RAW/mk/evt-$SRC"; rm -rf "$D"; mkdir -p "$D/ck"
cp -a "$RAW/save/d$SRC/ck/." "$D/ck/"; rm -f "$D/ck/READY"
node -e "
const fs=require('fs');
const P={v:1,tag:'t1543',seed:1,days:$DST,every:$N,dir:'$D',ck:$SRC,segs:[],done:false,started:new Date().toISOString(),tries:0,
  env:{NODE_OPTIONS:'--max-old-space-size=6144 --require $ROOT/scripts/t1526-probe.js --require $ROOT/scripts/t1543-ear.js',VILLAGE_DAY_MS:'60000',T745_VCLOCK:'1',T1526_EAR:'$D/p-hanbando',T1543_EAR:'$D/ear'}};
fs.writeFileSync('$D/progress.json',JSON.stringify(P,null,1));"
timeout 40m node scripts/t1308-long-run.js --resume "$D" > "$D/run.log" 2>&1
rc=$?
cat "$D"/seg-*.log 2>/dev/null | grep -a -E "다리 완공|소멸|폐촌|econ day" > "$D/zlog.txt"
echo "EXIT $rc" > "$RAW/mk/evt-$SRC.done"
