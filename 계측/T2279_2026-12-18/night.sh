#!/bin/bash
# T2279 — ring 정본 판틀 세계 날 339 체크포인트(끔 · 켬 따로 자람 · 1020)를 T2274 판틀(실제 시계 · 하루 24분 · 몸 무제한 · T1517_WAR_SNAP=0)로 띄워 가장 추운 밤(날 339 · 끔 −6.15 · 켬 −8.89 ℃) 한 판씩
#   bash night.sh off:1 on:1 · 몸 날 = econ 날(T2128_DAY_ADD=0) · 32분 · 판 폴더 /dev/shm/t2279/live-<팔>-<번>
cd /home/user/Mini; O=/home/user/t2279; mkdir -p $O
for x in "$@"; do arm=${x%%:*}; k=${x##*:}; D=/dev/shm/t2279/live-$arm-$k; rm -rf $D; mkdir -p $D; tar xzf /mnt/project-files/worlds/T2279/ring-$arm-1020-339.tgz -C $D
  E=""; [ $arm = on ] && E="T2147_HANBANDO_NORMALS=1"
  env $E VILLAGE_NPC_CAP=Infinity VILLAGE_DAY_MS=1440000 T1517_WAR_SNAP=0 T2128_DAY_ADD=0 T2128_LIVE_MIN=32 T2279_SYNC_OUT=$O/sync-$arm-$k.json TMPDIR=/dev/shm/t2279/tmp node 계측/T2279_2026-12-18/live-run.js $D /dev/shm/t2279/who-$arm-$k > $O/run-$arm-$k.out 2>&1
  b=$(ls -S /dev/shm/t2279/who-$arm-$k.*.json 2>/dev/null | head -1); [ -n "$b" ] && cp $b $O/who-$arm-$k.json; grep -a 'T2147\|평년\|기후' $D/live.log | head -5 > $O/clim-$arm-$k.txt; cp $D/live.log $O/live-$arm-$k.log 2>/dev/null; rm -rf $D; done
echo done > $O/night.done
