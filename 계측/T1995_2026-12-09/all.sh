#!/bin/bash
cd /home/user/t1995/lab
for s in 1020 7 42; do [ -f off-$s.done ] || ./run.sh off-$s $s; [ -f on-$s.done ] || ./run.sh on-$s $s T1995_TOOL_USE_FLOOR=1; done
