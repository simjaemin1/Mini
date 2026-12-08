#!/bin/bash
t=$1; cd /home/user/Mini; s=$(date +%s)
T1929_FAMINE_MF=1 timeout 600 node scripts/$t > /tmp/t1935/core/$t.log 2>&1; rc=$?
echo "$rc $(( $(date +%s)-s )) $t" >> /tmp/t1935/core/rc.txt
