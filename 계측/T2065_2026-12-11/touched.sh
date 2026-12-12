#!/bin/bash
# T2065 touched 남은 161 — core/srv/long/이름 하네스로 안 덮인 것 · long 끝난 뒤
cd /home/user/Mini-wb; D=계측/T2065_2026-12-11; G=$D/gates; P=$D/PROGRESS.md; export LIB_PORT_HOLD_MS=7200000 DISPLAY=:99
while [ ! -f $D/chain.done ]; do sleep 20; done
[ -f $D/trem.done ] && exit 0
pgrep Xvfb >/dev/null || (Xvfb :99 -screen 0 1600x900x24 >/dev/null 2>&1 &)
echo "[trem] 시작 $(date -u +%H:%M)" >> $P
bash scripts/run-regress.sh -j 2 $(cat $G/touched_rem_list.txt) > $G/touched_rem.txt 2>&1; echo "exit $?" >> $G/touched_rem.txt
touch $D/trem.done; echo "[trem] 끝 $(date -u +%H:%M)" >> $P
