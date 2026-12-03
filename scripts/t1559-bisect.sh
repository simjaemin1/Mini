#!/usr/bin/env bash
# 다섯 늘 빨강의 첫 빨강 착지 — 첫 부모 main 역사 위 git bisect(워크트리 /tmp/t1559/wt · 하네스는 그 착지의 것)
set -u; cd /home/user/Mini || exit 2
W=/tmp/t1559; D=/home/user/Mini/계측/T1559_2026-12-03; mkdir -p $D/done
GOOD=0ab6dd0aa; BAD=a23a76c57
for h in test-moment-lot test-t1415-wakeq test-village-boot-mem test-vil-fast test-t1399-tok; do
  [ -f $W/done/bis_$h ] && continue
  cd $W/wt && git bisect reset -q >/dev/null 2>&1; git checkout -q --detach $BAD
  git bisect start --first-parent $BAD $GOOD >/dev/null
  git bisect run bash /home/user/Mini/scripts/t1559-bisect-step.sh $h > $W/log/bisect_$h.txt 2>&1
  git bisect log > $W/log/bisect_log_$h.txt 2>&1
  echo "$h $(grep -a -m1 'is the first bad commit' -B0 -A0 $W/log/bisect_$h.txt) $(grep -a -A1 'is the first bad commit' $W/log/bisect_$h.txt | tail -1)" > $W/done/bis_$h
  git bisect reset -q >/dev/null 2>&1
done
echo ALLDONE > $W/done/ALL_bisect
