#!/bin/bash
# T2290 판 줄 — 끝난 것은 건너뜀(표지 파일) · 다시 부르면 이어 감
U=/home/user/us2290; C=$(cat $U/code.txt); Q=$U/queue.log; W=/home/user/w-code
cd $W
step() { [ -f $U/done.$1 ] && return 0; echo "$(date -u +%T) 시작 $1" >> $Q; shift_name=$1; shift; "$@"; local r=$?; echo "$(date -u +%T) 끝 $shift_name rc=$r" >> $Q; touch $U/done.$shift_name; }
# 1) 정본 켬 세 시드(par 2) ‖ 그림자 견줌 µs 판(셈 판 · 시계 아님)
if [ ! -f $U/done.canon-on ] || [ ! -f $U/done.shadow ]; then
  ( step canon-on env T2290_SWEEP=1 T2290_CARAVAN=1 node scripts/server-baseline-check.js 계측/서버기준선_2026-12-14_ring.json --vclock --par 2 > $U/canon-on.log 2>&1 ) &
  ( mkdir -p $U/shadow; step shadow env T2290_SWEEP=v T2290_CARAVAN=v T646_DIR=$U/shadow T646_TPL=$U/tpl/tpl-t100.db node scripts/t646-anatomy.js run inf v1 --seg --ref $C > $U/shadow/run-v1.out 2> $U/shadow/run-v1.err ) &
  wait
fi
# 2) 정본 끔(손잡이 없음) 세 시드
step canon-off node scripts/server-baseline-check.js 계측/서버기준선_2026-12-14_ring.json --vclock --par 2 > $U/canon-off.log 2>&1
# 3) µs 판 끔 ↔ 켬 번갈아 다섯 쌍(곁 판 0)
step us node scripts/us-line.js run --dir $U/run --tpl $U/tpl/tpl-t100.db --n 5 --arm off=$C --arm on=$C:T2290_SWEEP=1,T2290_CARAVAN=1 > $U/us.log 2>&1
echo "$(date -u +%T) 줄 끝" >> $Q; touch $U/queue.done
