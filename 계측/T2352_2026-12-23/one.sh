#!/bin/bash
# one.sh <길> <이름표> <하네스> [env=…] — 새 그물 안에서 하네스 하나 · 줄마다 지난 초 · 끝에 .rc
L=$1 N=$2 H=$3; shift 3; O=/home/user/t2352/log; W=${ROOTW:-/home/user/t2352/w}; cd $W
rm -rf /home/user/t2352/tmp$L; mkdir -p /home/user/t2352/tmp$L /tmp/lp-$L; rm -f $O/$N.rc
S=$(date +%s)
env "$@" TMPDIR=/home/user/t2352/tmp$L LIB_PORT_DIR=/tmp/lp-$L NM=$N H=$H unshare -n bash -c 'python3 -c "
import fcntl,socket,struct
s=socket.socket();r=struct.pack(\"16sh\",b\"lo\",0x1|0x8|0x40);fcntl.ioctl(s,0x8914,r+b\"\0\"*14)"; node scripts/$H.js; echo $? > /home/user/t2352/log/$NM.rc' 2>&1 | while IFS= read -r l; do echo "[$(( $(date +%s)-S ))] $l"; done > $O/$N.log
echo "$N rc $(cat $O/$N.rc 2>/dev/null) $(( $(date +%s)-S ))초" >> $O/results.txt
