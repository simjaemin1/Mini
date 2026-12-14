#!/bin/bash
# sweep.sh <이름> <나무> <목록> <P> — 하네스 rc
N=$1; T=$2; L=$3; P=$4; O=/root/t1945r/sweep-$N; mkdir -p $O; cd $T
one() { timeout ${CAP:-240} node scripts/$1 > $O/$1.log 2>&1; echo "$1 $?" >> $O/rc.txt; }
export -f one; export O
cat $L | xargs -P $P -I{} bash -c 'one {}'
echo done >> $O/rc.txt
