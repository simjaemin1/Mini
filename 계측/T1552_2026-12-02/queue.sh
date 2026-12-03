#!/usr/bin/env bash
# 순서대로 한 판씩(긴 판 동시 둘까지 — 기준선이 하나) — 끝나면 done 표지
H=$(dirname "$0"); W="ENABLE_BANDITS=0 WAR_FIXTURE=assault WAR_FIXTURE_DAY=40 T1548_FIX_ONCE=1"
bash $H/job.sh uW 61 - $W
bash $H/job.sh cW41 61 41 $W
bash $H/job.sh cW40 61 40 $W
echo done > $H/war-queue.done
