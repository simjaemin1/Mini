#!/usr/bin/env bash
# T1524 한 판 — job.sh <seg|one> <off|on> <시드> [날=1460]   (제품 손 0 · 관찰기만)
#   seg = 100날 마디(판 자 --every 100 · 마디마다 새 존 프로세스 — 이어 돌 수 있다 · 힙은 마디마다 리셋) · 힙 6 GB(판 자 기본)
#   one = 안 끊은 한 프로세스 · 기본 힙(LONG_RUN_HEAP_MB=0 · T1434 def 판과 같다) — 넘치는 날 · 상자가 다시 뜨면 처음부터(앞 시도 곡선은 attempt-N 으로 남긴다)
#   끔 세계 env = T400_BUILD_ACT=0 VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1 · 켬 = + T1500_HEAP_TRIM=1
#   곁 짐: 끈 것 = gc PerformanceObserver(관찰기) · t650 지문 · bodyprint · 스냅숏 / 못 끈 것 = 판 자가 늘 얹는 t740 지문(≈30 KB/날) · 존 `_gcObs`
set -u
kind=$1; arm=$2; seed=$3; days=${4:-1460}
R=/home/user/t1524; O=/home/user/t1524-out; OBS=$R/계측/T1524_2026-11-28/t1524-observe.js
id=$kind-$arm-$seed; D=$O/runs/$id
[ -f $O/done/$id ] && exit 0
KN=""; [ "$arm" = on ] && KN="T1500_HEAP_TRIM=1"
cd $R
if [ "$kind" = seg ]; then
  mkdir -p $D/tmp; HP="LONG_RUN_HEAP_MB=6144"; EV=100
else
  # 안 끊은 판 — 앞 시도가 끝나지 않았으면 곡선만 남기고 처음부터
  if [ -d $D ] && ! grep -q '"done": true' $D/progress.json 2>/dev/null; then
    n=$(ls -d $O/runs/$id.attempt* 2>/dev/null | wc -l); mkdir -p $O/runs/$id.attempt$n
    cp $D/obs/day-$seed.jsonl $D/progress.json $O/runs/$id.attempt$n/ 2>/dev/null; rm -rf $D
    echo "$(date -u +%FT%TZ) $id 앞 시도 → attempt$n · 처음부터" >> $O/meta.txt
  fi
  mkdir -p $D/tmp; HP="LONG_RUN_HEAP_MB=0"; EV=$days
fi
mkdir -p $D/obs
COM="env $KN $HP T400_BUILD_ACT=0 VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1 TMPDIR=$D/tmp T1524_OBS=$D/obs T1524_CENSUS=50 NODE_OPTIONS=-r\ $OBS"
if [ -f $D/progress.json ]; then
  eval "$COM node scripts/t1308-long-run.js --resume $D" >> $D/runner.out 2>&1 < /dev/null
else
  eval "$COM node scripts/t1308-long-run.js $days $seed --every $EV --dir $D --tag $id" >> $D/runner.out 2>&1 < /dev/null
fi
rc=$?
if grep -q '"done": true' $D/progress.json 2>/dev/null; then echo "$(date -u +%FT%TZ) rc=$rc" > $O/done/$id; else echo "$(date -u +%FT%TZ) $id 끝나지 않고 나옴 rc=$rc" >> $O/meta.txt; fi
