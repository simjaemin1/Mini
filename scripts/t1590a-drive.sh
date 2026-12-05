#!/usr/bin/env bash
# (@regress 없음 — 러너 밖 · T1590 계측) mk 끝 대기 → T696 끔(=0) → 켬(=1) 차례로. 끝 표시 /var/tmp/t1590a/drive.done
export RAW=/var/tmp/t1590a; cd "$(dirname "$0")/.." || exit 2
ND="${ND:-80}"
while [ ! -e $RAW/save/d31/ck/READY ] && [ ! -e $RAW/mk/gen-31.done ]; do sleep 20; done
[ -e $RAW/save/d31/ck/READY ] || { echo "mk failed" > $RAW/drive.done; exit 1; }
for a in 0 1; do
  bash scripts/t1590a-run.sh t696-$a on src=31 day=60000 jump=1562 fence=1 ndays=$ND cap=$((ND*60+600)) keep=a$a T1551_DONE_PLUS=100000 T696_ROAD_TAIL=$a
done
echo "done $(date +%s)" > $RAW/drive.done
