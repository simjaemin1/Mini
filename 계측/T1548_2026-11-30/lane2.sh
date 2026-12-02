#!/usr/bin/env bash
# lane2.sh <이름> "<job2 인자>" … — 조건 판용 레인. 러너가 4 개 미만일 때만 판을 띄운다(CPU 4 · 동시 4판 한도) · flock 으로 한 번에 하나만 문을 연다.
O=/home/user/t1548-out; H="$(cd "$(dirname "$0")" && pwd)"; L=$1; shift
mkdir -p $O
if [ -f $O/lane-$L.pid ] && kill -0 $(cat $O/lane-$L.pid) 2>/dev/null && grep -q lane2.sh /proc/$(cat $O/lane-$L.pid)/cmdline 2>/dev/null; then exit 0; fi
echo $$ > $O/lane-$L.pid
for j in "$@"; do
  id=${j%% *}
  [ -f $O/done/$id ] && continue
  ( flock 9
    while [ "$(pgrep -fc 'scripts/t1308-long-run.js')" -ge "${T1548_MAXRUN:-4}" ]; do sleep 20; done
    nohup bash $H/job2.sh $j > /dev/null 2>&1 < /dev/null 9>&- &
    sleep 30 ) 9>$O/gate.lock
  while [ ! -f $O/done/$id ] && pgrep -f "runs/$id " > /dev/null; do sleep 15; done
done
rm -f $O/lane-$L.pid
