#!/usr/bin/env bash
# lane.sh <이름> "<job 인자>" "<job 인자>" … — 한 줄(레인)에서 판을 차례로. 같은 레인이 이미 살아 있으면 나간다.
O=/home/user/t1524-out; H="$(cd "$(dirname "$0")" && pwd)"; L=$1; shift
if [ -f $O/lane-$L.pid ] && kill -0 $(cat $O/lane-$L.pid) 2>/dev/null && grep -q lane.sh /proc/$(cat $O/lane-$L.pid)/cmdline 2>/dev/null; then exit 0; fi
echo $$ > $O/lane-$L.pid
for j in "$@"; do bash $H/job.sh $j; done
rm -f $O/lane-$L.pid
