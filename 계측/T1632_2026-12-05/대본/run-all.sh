#!/bin/bash
# T1632 열 판 — 동시 4 · 판마다 끝나면 done 표지만(커밋은 사람이) · 끝에 ALL.done
HERE=/home/user/Mini/계측/T1632_2026-12-05; PAN=$HERE/판
S=/tmp/claude-0/-home-user-Mini/b6380702-943a-51e2-9935-6cef2859bf87/scratchpad/t1632
mkdir -p $S $PAN; export S PAN HERE
rm -f $PAN/ALL.done
one() { bash $HERE/대본/runc.sh $1 1020 200; echo "$1 $(date +%H:%M:%S)" >> $PAN/done.txt; }
export -f one
printf '%s\n' a40 anone bnone b40 a60 a80 a120 b60 b80 b120 | xargs -P 4 -I{} bash -c 'one {}'
touch $PAN/ALL.done
