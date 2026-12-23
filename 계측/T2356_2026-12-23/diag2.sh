#!/bin/bash
# diag2.sh <이름> <0|1> <파일> <늦춤>
cd /home/user/wo; unshare -n bash -c "python3 /home/user/lanes/loup.py; export T2356_SLOW_MS=$4 OFFDIAG=$2 LIB_PORT_DIR=/tmp/lp-d$1; node scripts/$3" > /home/user/onb/d$1.log 2>&1
