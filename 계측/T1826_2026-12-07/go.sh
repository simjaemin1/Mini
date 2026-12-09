#!/bin/bash
A=$1; cd /tmp/wt1826 && SBC_HOOK=1 node scripts/t1308-long-run.js --resume /tmp/t1826s/$A >> /tmp/t1826s/$A.out 2>&1; echo "$(date +%H:%M) $A rc=$?" >> /tmp/t1826s/done.txt
