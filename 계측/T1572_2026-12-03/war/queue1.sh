#!/usr/bin/env bash
H=$(cd "$(dirname "$0")" && pwd); W="ENABLE_BANDITS=0 WAR_FIXTURE=assault WAR_FIXTURE_DAY=40 T1548_FIX_ONCE=1"
bash $H/job.sh uW 70 - - $W
echo done > ${T1572_OUT:-/tmp/t1572-out}/q1.done
