#!/bin/bash
# e2e.sh <이름> [인자…] — 제 그물 이름공간에서 forage 하네스 한 판(env 그대로 물림)
n=$1; shift; cd /home/user/Mini
unshare -n bash -c "python3 /home/user/lanes/loup.py; export NODE_PATH=/opt/node22/lib/node_modules LIB_PORT_DIR=/tmp/lp-e; node scripts/${E2E:-e2e-forage-village.js} $*" > /home/user/onb/e-$n.log 2>&1; echo "rc=$?" >> /home/user/onb/e-$n.log
