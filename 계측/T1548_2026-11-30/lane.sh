#!/usr/bin/env bash
# lane.sh <이름> "<job 인자>" … — 레인 하나(판을 차례로). 같은 레인이 살아 있으면 나간다.
O=/home/user/t1548-out; H="$(cd "$(dirname "$0")" && pwd)"; L=$1; shift
mkdir -p $O
if [ -f $O/lane-$L.pid ] && kill -0 $(cat $O/lane-$L.pid) 2>/dev/null && grep -q lane.sh /proc/$(cat $O/lane-$L.pid)/cmdline 2>/dev/null; then exit 0; fi
echo $$ > $O/lane-$L.pid
for j in "$@"; do bash $H/job.sh $j; done
rm -f $O/lane-$L.pid
