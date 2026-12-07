#!/bin/bash
# 넷씩 나란히
cd /home/user/Mini/계측/T1823_2026-12-07
cat jobs.txt | xargs -P 4 -L 1 bash run.sh
echo ALLDONE >> /tmp/t1823r/done.txt
