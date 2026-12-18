#!/bin/bash
# stopat.sh <팔> <날> — 그 팔 progress.txt 가 "마디 <날> →" 를 보이면(체크포인트 <날> 이 섬) 러너 · 존을 죽인다
w=$1; d=$2
until grep -q "마디 $d →" /home/user/t2284run/$w/progress.txt 2>/dev/null; do sleep 15; done
for p in $(pgrep -f "t1308-long-run.js --resume /home/user/t2284run/$w\$"); do kill -9 $p; done
for p in $(pgrep -f zone.js); do tr '\0' '\n' < /proc/$p/environ 2>/dev/null | grep -q "^T577_OUT=/home/user/t2284run/$w" && kill -9 $p; done
echo "$(date +%T) 멈춤 $w @$d" >> /home/user/t2284/stop.log
