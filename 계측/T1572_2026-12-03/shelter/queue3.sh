#!/usr/bin/env bash
# 3차 — 인과 시험 고침(use strict 라 arguments 가 안 따라가서 꽂은 값이 안 넘어갔다) — 껐다 켠 판 cD40g 하나
H=$(cd "$(dirname "$0")" && pwd); W="ENABLE_BANDITS=0 WAR_FIXTURE=assault WAR_FIXTURE_DAY=40 T1548_FIX_ONCE=1"
export T1572_OUT=/tmp/t1572-sh2
bash $H/job.sh cD40g 62 40 - $W T1572_ARR_FORCE=/tmp/t1572-sh/runs/uWe/shelter-ear.jsonl
echo done > $T1572_OUT/q3.done
