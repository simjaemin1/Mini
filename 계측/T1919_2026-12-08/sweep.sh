#!/bin/bash
# sweep.sh <env 팔: seen|off> <목록> — CI core 하네스를 손잡이 env 하나로 돌려 rc 를 적는다(판마다 180초 상한)
ARM=$1; L=$2; O=/root/t1919r/sweep/$ARM; mkdir -p $O; cd /home/user/Mini
one() { n=$1; if [ "$ARM" = seen ]; then export T1419_FOOD_NEED=seen; else unset T1419_FOOD_NEED; fi
  timeout 180 node scripts/$n > $O/$n.log 2>&1; echo "$n $?" >> $O/rc.txt; }
export -f one; export ARM O
cat $L | xargs -P 2 -I{} bash -c 'one {}'
echo done >> $O/rc.txt
