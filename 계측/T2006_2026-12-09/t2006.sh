#!/bin/bash
cd /home/user/t1983/tools
NO="NODE_OPTIONS=--require /home/user/t1962/tools/t1951-obs.cjs --require /home/user/t1981/tools/t1970-bind.cjs --require /home/user/wt/scripts/t650-print.js --require /home/user/t1908/tools/t1879-obs.cjs"
for i in 1 2 3; do
  DAYS=73 bash arm.sh p${i}off T1951_KILL=72:21600 T1989_WALL_STAY=0 > ../p${i}off.sh.log 2>&1; rm -rf /home/user/t1983/p${i}off
  DAYS=73 bash arm.sh p${i}on T1951_KILL=72:21600 T1989_WALL_STAY=1 > ../p${i}on.sh.log 2>&1; rm -rf /home/user/t1983/p${i}on
done
DAYS=73 bash arm.sh z0off T1951_KILL=72:21600 T1989_WALL_STAY=0 "$NO" > ../z0off.sh.log 2>&1; rm -rf /home/user/t1983/z0off
DAYS=73 bash arm.sh z0on T1951_KILL=72:21600 T1989_WALL_STAY=1 "$NO" > ../z0on.sh.log 2>&1; rm -rf /home/user/t1983/z0on
echo done > ../t2006.done
