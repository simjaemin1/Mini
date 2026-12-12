#!/bin/bash
cd /home/user/t2010/lab
for s in 1020 7 42; do [ -f on-$s.done ] || ./run.sh on-$s $s T1815_FORGE_FIRE_ONCE=1; done
[ -f off-1020.done ] || ./run.sh off-1020 1020
