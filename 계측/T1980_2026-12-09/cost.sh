#!/bin/bash
# cost.sh <name> <snow 0|1> <port> — dn 세계(교역로 캐시 있음)를 복사해 300초
R=/root/t1980/$1; rm -rf $R; mkdir -p $R
P=$(ZP=$3 SNOW=$2 /root/t1980/boot.sh $R 0); sleep 300; ls -l $R/zone.db-wal | awk '{print $5}' > $R/wal.txt; kill -9 $P
