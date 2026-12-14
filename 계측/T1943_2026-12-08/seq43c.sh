#!/bin/bash
R=/home/user/t1933; L=$R/seq43.log
for a in "$@"; do
  set -- $a; bash $R/tools/both.sh "$@"; rm -f $R/$1/w.db $R/$1/w.db-wal $R/$1/w.db-shm; echo "arm $1 끝 $(date -u +%T)" >> $L
done
echo ALLDONE >> $L
