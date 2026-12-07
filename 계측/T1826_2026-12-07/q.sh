#!/bin/bash
cd /home/user/Mini/계측/T1826_2026-12-07
cat jobs.txt | xargs -P 4 -L 1 bash run.sh
# fp200 끔: 새 코드(691f51a2c) ↔ T1826 앞(9317fe594)
TAG=new WT=/home/user/Mini bash run.sh fp200 1020 & TAG=old WT=/tmp/wt1826old bash run.sh fp200 1020 & wait
echo ALLDONE >> /tmp/t1826r/done.txt
