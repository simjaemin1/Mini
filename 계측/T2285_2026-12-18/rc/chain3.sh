#!/bin/bash
cd /home/user/t2285rc
./go.sh r3 /home/user/w85
sleep 5; ./go.sh r4 /home/user/w85
sleep 5; ./go.sh r5 /home/user/w85 '"T2285_SITES_FAST":"0","T2285_RING_PRE":"0"'
touch chain3.done
