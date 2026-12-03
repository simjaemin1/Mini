#!/usr/bin/env bash
# T1552 전쟁 짝 판(T1548 job2.sh 꼴 · 로컬 경로) — job.sh <id> <날> <끊는 날|-> [env 이름=값 …] · 손잡이 env 없음 = 새 기본(켬)
set -u
id=$1; days=$2; cut=$3; shift 3
R=${T1552_ROOT:-/tmp/claude-0/-home-claude/ace4c34c-a8d7-54d6-9e36-d0dcfe9c2435/scratchpad/mini}; O=/tmp/claude-0/-home-claude/ace4c34c-a8d7-54d6-9e36-d0dcfe9c2435/scratchpad/t1552-out
OBS=$R/계측/T1548_2026-11-30/t1548-observe2.js; D=$O/runs/$id; seed=1020
[ -f $O/done/$id ] && exit 0
mkdir -p $D/tmp $D/obs; cd $R
CUT="--every $days"; [ "$cut" != "-" ] && CUT="--cuts $cut"
ENVS="T400_BUILD_ACT=0 VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1 $* LONG_RUN_HEAP_MB=4096 TMPDIR=$D/tmp T1548_OBS=$D/obs T1548_TAG=$id"
env $ENVS NODE_OPTIONS="-r $OBS" nice -n 5 node scripts/t1308-long-run.js $days $seed $CUT --dir $D --tag $id >> $D/runner.out 2>&1 < /dev/null
rc=$?
if grep -q '"done": true' $D/progress.json 2>/dev/null; then echo "$(date -u +%FT%TZ) rc=$rc" > $O/done/$id; else echo "$(date -u +%FT%TZ) $id 끝나지 않고 나옴 rc=$rc" >> $O/meta.txt; fi
