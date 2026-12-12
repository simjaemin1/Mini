#!/bin/bash
cd /home/user/t2000/lab
for s in 1020 7 42; do [ -f off-$s.done ] || ./run.sh off-$s $s; [ -f sell-$s.done ] || ./run.sh sell-$s $s T1995_TOOL_USE_FLOOR=sell; done
