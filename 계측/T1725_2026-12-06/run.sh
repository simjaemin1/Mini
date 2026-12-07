#!/bin/bash
n=$1; shift; cd /home/user/Mini
env "$@" T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1 T1452_SHADOW=1 PR_NOLEGS=1 T17_JSON=/tmp/t1725/$n.json PR_OUT=/tmp/t1725/${n}_raw.json node --max-old-space-size=8000 -r ./계측/T1725_2026-12-06/probe.js scripts/t17-metrics.js 400 1020 > /tmp/t1725/$n.log 2>&1; echo $? > /tmp/t1725/$n.rc
