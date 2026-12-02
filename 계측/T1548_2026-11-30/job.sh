#!/usr/bin/env bash
# T1548 한 판 — job.sh <id> <날> <끊는 날|-> <덤프 날들> [env 이름=값 …]   (제품 손 0 · 관찰기만 · 끝 표시 = $O/done/<id>)
#   세계 기본: T400_BUILD_ACT=0 VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1 · 시드 1020 (T1540 과 같음) — 뒤에 준 env 가 기본을 덮는다(쌍 두 쪽에 똑같이 줄 것)
set -u
id=$1; days=$2; cut=$3; dump=$4; shift 4
R=${T1548_ROOT:-/home/user/Mini}; O=/home/user/t1548-out; OBS=$R/계측/T1548_2026-11-30/t1548-observe.js; D=$O/runs/$id; seed=${T1548_SEED:-1020}
[ -f $O/done/$id ] && exit 0
pgrep -f "runs/$id " >/dev/null && exit 0
mkdir -p $D/tmp $D/obs $O/done; cd $R
DF=0; [ "$cut" != "-" ] && DF=1
CUT="--every $days"; [ "$cut" != "-" ] && CUT="--cuts $cut"
BASE="T400_BUILD_ACT=0 VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1"
for kv in "$@"; do k=${kv%%=*}; BASE=$(echo " $BASE" | sed -E "s/ $k=[^ ]*//"); done
COM="env $BASE $* LONG_RUN_HEAP_MB=6144 TMPDIR=$D/tmp T1548_OBS=$D/obs T1548_TAG=$id T1548_DUMP=$dump T1548_DUMP_FIRST=$DF NODE_OPTIONS=-r\ $OBS"
if [ -f $D/progress.json ]; then eval "$COM node scripts/t1308-long-run.js --resume $D" >> $D/runner.out 2>&1 < /dev/null
else eval "$COM node scripts/t1308-long-run.js $days $seed $CUT --dir $D --tag $id" >> $D/runner.out 2>&1 < /dev/null; fi
rc=$?
if grep -q '"done": true' $D/progress.json 2>/dev/null; then echo "$(date -u +%FT%TZ) rc=$rc" > $O/done/$id; else echo "$(date -u +%FT%TZ) $id 끝나지 않고 나옴 rc=$rc" >> $O/meta.txt; fi
