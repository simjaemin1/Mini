#!/bin/bash
until [ -f /home/user/r07/L.alldone ]; do sleep 10; done
/home/user/r07/bin/runs2.sh /home/user/old07 O 10 scripts/_diag07.js
/home/user/r07/bin/runs2.sh /home/user/Mini N 20 scripts/e2e-onboarding.js
touch /home/user/r07/stop-load
kt(){ for c in $(pgrep -P $1); do kt $c; done; kill -9 $1 2>/dev/null; }
for p in $(pgrep -f r07/bin/load.sh); do kt $p; done; sleep 3; rm -rf /dev/shm/load*
/home/user/r07/bin/runs2.sh /home/user/Mini Q 10 scripts/_diag07.js
