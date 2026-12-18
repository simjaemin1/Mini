#!/bin/bash
# $1 이름  $2 db  $3 날  $4 포트  나머지 = env
name=$1; db=$2; day=$3; port=$4; shift 4
cd /home/user/Mini; rm -rf /home/user/t2283/runs/$name
env T2261_BERRY_SEASON=1 "$@" timeout 4800 node 계측/T2283_2026-12-18/bot283.js --base $db --day $day --guests ${G:-임업1,어촌1,광산4} --min 60 --port $port --outdir /home/user/t2283/runs/$name > /home/user/t2283/runs/$name.log 2>&1
echo "$name rc=$? $(date +%H:%M)" >> /home/user/t2283/runs/done.txt
