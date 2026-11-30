#!/usr/bin/env bash
# === scripts/t1543-saver.sh — 세계 만들기(`t1308-long-run`)가 날 N 체크포인트를 낼 때마다 그 `ck/` 를 $RAW/save/d<N>/ck 로 베낀다(다음 마디가 덮기 전에) [T1543 · 계측 카드] ===
# (@regress 없음 — 러너 밖 · 판 도구)  끝 표시 = save/d<N>/ck/READY.  쓰는 법: setsid nohup bash scripts/t1543-saver.sh < /dev/null > $RAW/saver.log 2>&1 &
RAW="${RAW:-/var/tmp/t1543w}"; P="$RAW/mk/chain/progress.json"
while :; do
  ck=$(node -e "try{console.log(JSON.parse(require('fs').readFileSync('$P','utf8')).ck|0)}catch(e){console.log(0)}")
  if [ "${ck:-0}" -gt 0 ] && [ ! -e "$RAW/save/d$ck/ck/READY" ] && ls "$RAW/mk/chain/ck/stop-$ck.json" >/dev/null 2>&1; then
    rm -rf "$RAW/save/d$ck.tmp"; mkdir -p "$RAW/save/d$ck.tmp/ck"; cp -a "$RAW/mk/chain/ck/." "$RAW/save/d$ck.tmp/ck/"
    rm -rf "$RAW/save/d$ck"; mv "$RAW/save/d$ck.tmp" "$RAW/save/d$ck"; touch "$RAW/save/d$ck/ck/READY"
    echo "$(date +%H:%M:%S) saved d$ck"; echo "- $(date +%H:%M) save d$ck READY" >> "$RAW/STATE.md"
  fi
  [ -e "$RAW/mk/chain.done" ] && [ "$ck" = "$(node -e "try{console.log(JSON.parse(require('fs').readFileSync('$P','utf8')).days-1)}catch(e){console.log(-1)}")" ] && break
  sleep 20
done
