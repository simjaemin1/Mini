#!/bin/bash
# $1 = days  $2 = port base
cd /home/user/Mini
T577_PORT_BASE=$2 node scripts/server-baseline-check.js --make /home/user/t2283/w/w$1.json --days $1 --seeds 1020 --vclock --side off > /home/user/t2283/w/mk$1.log 2>&1
echo "rc=$?" >> /home/user/t2283/w/mk$1.log
d=$(ls -td /tmp/sbc-* | head -1); echo "dir=$d" >> /home/user/t2283/w/mk$1.log
