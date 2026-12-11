#!/bin/bash
# T2018 판틀 — dry 정본 세 시드 400날(가상 시계 · 차례로) · 관찰기 t2018-stuck-obs + 가짜 일 훅(T1857_FAKE 가 있을 때만 닿음)
# 쓰기: bash run.sh <이름> [env ...]
a=$1; shift; R=/tmp/t2018
cd /home/user/bg; mkdir -p $R/$a
env "$@" TMPDIR=$R/$a T2018_OBS=$R/$a/obs NODE_OPTIONS="--require /home/user/bg/scripts/t2018-stuck-obs.cjs --require /home/user/bg/계측/T2018_2026-12-09/t1857-fake.cjs" \
  node scripts/server-baseline-check.js 계측/서버기준선_2026-12-09_dry.json --plan 1020:400,7:400,42:400 --par 1 --vclock > $R/$a.out 2>&1
echo "rc=$?" >> $R/$a.out
