#!/bin/bash
cd /home/user/Mini
/home/user/t2284/stopat.sh N 140
cp -r /dev/shm/t2284/N/ck /dev/shm/t2284/ck140-N; echo "$(date +%T) N ck140 복사" >> /home/user/t2284/stop.log
bash 계측/T2284_2026-12-18/run284.sh B 280 '{"T122_STUMP_Y":"1","T122_TREE_Y":"11.5"}'
echo "$(date +%T) B 띄움" >> /home/user/t2284/stop.log
