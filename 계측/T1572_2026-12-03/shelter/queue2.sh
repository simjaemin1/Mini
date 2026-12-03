#!/usr/bin/env bash
# 2차 — 새로 굽기(fresh) 읽기 + 인과 시험(안 끈 판 도착 지점을 껐다 켠 판에 꽂기)
H=$(cd "$(dirname "$0")" && pwd); W="ENABLE_BANDITS=0 WAR_FIXTURE=assault WAR_FIXTURE_DAY=40 T1548_FIX_ONCE=1"
export T1572_OUT=/tmp/t1572-sh2; mkdir -p $T1572_OUT
bash $H/job.sh uWf 62 - - $W T1572_ARR_FRESH=1 &
bash $H/job.sh cD40f 62 40 - $W T1572_ARR_FRESH=1 T1572_ARR_FORCE=/tmp/t1572-sh/runs/uWe/shelter-ear.jsonl
wait
echo done > $T1572_OUT/q.done
