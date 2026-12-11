#!/bin/bash
# T2031 날 마감 팔 — 한 판씩(포트 3010/3020 하나) · 판 폴더 /home/user/t2031/<팔>
cd /home/user/Mini
P=계측/T1979_2026-12-09/t1979-probe.js; CK=/home/user/t1979/src/ck; H=/home/user/Mini/계측/T2031_2026-12-09/dayclose-arms.cjs
run() { n=$1; shift; [ -f /home/user/t2031/$n.done ] && return; env T1979_MODE=dayclose T1979_EXTRA_REQ=$H "$@" timeout 2400 node $P /home/user/t2031/$n $CK > /home/user/t2031/$n.out 2>&1; echo "rc=$?" >> /home/user/t2031/$n.out; touch /home/user/t2031/$n.done; }
mkdir -p /home/user/t2031
for a in "$@"; do
  case $a in
    hooks) run hooks ;;
    nohook) run nohook T1627_NO_SIDE=1 T1979_NOKEEP=1 ;;
    cache) run cache T1627_NO_SIDE=1 T1979_NOKEEP=1 T2031_P_CACHE=-65536 ;;
    nowk) run nowk T1627_NO_SIDE=1 T1979_NOKEEP=1 T696_WAL=0 ;;
    mmap) run mmap T1627_NO_SIDE=1 T1979_NOKEEP=1 T2031_P_MMAP=268435456 ;;
    rep1) run rep1 T1627_NO_SIDE=1 T1979_NOKEEP=1 T2031_REPEAT=1 ;;
    rep2) run rep2 T1627_NO_SIDE=1 T1979_NOKEEP=1 T2031_REPEAT=1 ;;
  esac
done
echo ALLDONE > /home/user/t2031/all.done
