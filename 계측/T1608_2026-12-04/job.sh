#!/usr/bin/env bash
# T1572 전쟁 교전 중 저장 판 — job.sh <id> <날> <끊는 날 이름|-> <T1572_CUT 규칙|-> [env 이름=값 …]
#  끊는 날 이름 = t1308 러너 `--cuts` 에 주는 숫자(첫 마디 끝 이름 · 우리 훅이 먼저 끊으니 그 날 장부는 안 온다) · 규칙 `-` = 읽기만
set -u
id=$1; days=$2; cut=$3; rule=$4; shift 4
H=/workspace/Mini-T1531/계측/T1572_2026-12-03/war; R=${T1572_ROOT:-/workspace/Mini-T1531}; O=${T1572_OUT:-/workspace/scratch/t1608-diag}
OBS=$R/계측/T1548_2026-11-30/t1548-observe2.js; HOOK=${T1608_HOOK:-$H/midcut-hook.js}; PROBE=/workspace/Mini-T1531/계측/T1587_2026-12-03/diag/probe-hook.js; D=$O/runs/$id; seed=1020
if [ -f "$O/done/$id" ]; then
  if [ "$rule" != "-" ]; then node "$R/계측/T1608_2026-12-04/assert-cut.js" "$D" "$rule"; exit $?; fi
  exit 0
fi
mkdir -p $D/tmp $D/obs $O/done; cd $R
CUT="--every $days"; [ "$cut" != "-" ] && CUT="--cuts $cut"
RULE=""; [ "$rule" != "-" ] && RULE="T1572_CUT=$rule"
ENVS="T400_BUILD_ACT=0 VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1 $* $RULE T1572_LOG=$D/midcut.jsonl T1587_LOG=$D/probe.jsonl LONG_RUN_HEAP_MB=3072 TMPDIR=$D/tmp T1548_OBS=$D/obs T1548_TAG=$id T1548_DUMP=${T1608_DUMPS:-45,46,60,66} T1548_DUMP_FIRST=${T1608_DUMP_FIRST:-1} T1587_SKIPLOG=$D/skip.jsonl T1608_AUDIT=$D/audit.jsonl"
env $ENVS NODE_OPTIONS="-r $OBS -r $HOOK -r $PROBE -r $R/계측/T1587_2026-12-03/diag/skip-probe.js -r $R/계측/T1608_2026-12-04/frame-audit.js" nice -n 5 node scripts/t1308-long-run.js $days $seed $CUT --dir $D --tag $id >> $D/runner.out 2>&1 < /dev/null
rc=$?
if [ "$rule" != "-" ]; then
  node "$R/계측/T1608_2026-12-04/assert-cut.js" "$D" "$rule" >> "$D/runner.out" 2>&1
  cut_rc=$?
  if [ "$cut_rc" != 0 ]; then echo "$(date -u +%FT%TZ) $id actual CUT assertion failed rc=$cut_rc" >> "$O/meta.txt"; exit "$cut_rc"; fi
fi
if grep -q '"done": true' $D/progress.json 2>/dev/null; then echo "$(date -u +%FT%TZ) rc=$rc" > $O/done/$id; else echo "$(date -u +%FT%TZ) $id 끝나지 않고 나옴 rc=$rc" >> $O/meta.txt; fi
