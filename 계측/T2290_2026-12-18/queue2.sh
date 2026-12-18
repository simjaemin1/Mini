#!/bin/bash
U=/home/user/us2290; C=$(cat $U/code.txt); Q=$U/queue.log; cd /home/user/w-code
if [ ! -f $U/off.done ]; then echo "$(date -u +%T) 시작 canon-off(par 3)" >> $Q
  node scripts/server-baseline-check.js 계측/서버기준선_2026-12-14_ring.json --vclock --par 3 > $U/canon-off.log 2>&1; echo "$(date -u +%T) 끝 canon-off rc=$?" >> $Q; touch $U/off.done; fi
until [ -f $U/canon-on-real.done ] || grep -q "끝 canon-on" $Q; do sleep 20; done
echo "$(date -u +%T) 시작 us" >> $Q
node scripts/us-line.js run --dir $U/run --tpl $U/tpl/tpl-t100.db --n 5 --arm off=$C --arm on=$C:T2290_SWEEP=1,T2290_CARAVAN=1 > $U/us.log 2>&1
echo "$(date -u +%T) 끝 us rc=$?" >> $Q; touch $U/queue2.done
