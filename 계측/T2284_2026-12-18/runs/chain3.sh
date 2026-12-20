#!/bin/bash
cd /home/user/Mini
/home/user/t2284/stopat.sh B 130 &
/home/user/t2284/stopat.sh C 130
wait
timeout 900 node 계측/T2284_2026-12-18/shot284.js 빨리자람 /home/user/t2284/shot /home/user/t2284run/B/ck '{"T122_STUMP_Y":"1","T122_TREE_Y":"11.5"}' >> /home/user/t2284/shot.log 2>&1
timeout 900 node 계측/T2284_2026-12-18/shot284.js 무거운나무 /home/user/t2284/shot /home/user/t2284run/C/ck '{"T2284_TREE_F":"6.5"}' >> /home/user/t2284/shot.log 2>&1
echo "$(date +%T) 그림 끝" >> /home/user/t2284/stop.log
