#!/usr/bin/env bash
# (@regress 없음 — 러너 밖 · T1541 판 사슬 끝 둘 — 조용한 틀에서 홀로: ① test-route-persist(가지 — 붐빌 때 ⑥ · ⑨ 가 빨갰다 · main 과 맞댐) ② 실시계 켬(지금 꼴 — 떠나는 다리 들어간 뒤)
set -u
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$ROOT" || exit 2
export RAW="${RAW:-/var/tmp/t1541w}"
while [ -n "${WAITF:-}" ] && ! grep -q "^rc=" "$WAITF" 2>/dev/null; do sleep 20; done
(timeout 2400 node scripts/test-route-persist.js > "$RAW/h-route-persist-quiet.out" 2>&1; echo "rc=$?" >> "$RAW/h-route-persist-quiet.out")
bash scripts/t1503-run.sh RIG_ON2 rig off T1503_MODE=boot T1503_NOALIGN=1 VILLAGE_DAY_MS=60000 T1503_SECS=1200 T1503_AFTER=1150 T1503_BOTS=8 T1541_RIG=1 T1541_ROUTE_AGE=1
echo done > "$RAW/done/CHAIN6.done"
