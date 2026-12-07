#!/bin/bash
A=$1; cd /home/user/s5wt1790 && SBC_HOOK=1 node scripts/t1308-long-run.js --resume /tmp/t1790/$A >> /tmp/t1790/$A.out 2>&1; echo "$(date +%H:%M) $A rc=$?" >> /tmp/t1790/done.txt
