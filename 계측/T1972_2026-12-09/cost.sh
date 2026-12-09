#!/bin/bash
# cost.sh <name> <snow 0|1> — 새 세계 · 마을 하루 60초 · 300초 돌리고 죽임
R=/root/t1972/rs/$1; rm -rf $R; mkdir -p $R
sed "s/T487_SNOW=1/T487_SNOW=$2/" /root/t1972/rs/boot.sh > $R/boot.sh; chmod +x $R/boot.sh
P=$(ZP=$3 T1972_DAYSAVE=$4 $R/boot.sh $R 0); sleep 300; kill -9 $P
