#!/bin/bash
cd /tmp/t1784
while pgrep -f "lab84.js 365" >/dev/null; do sleep 5; done
xargs -P 4 -L 1 bash run.sh < jobs.txt
