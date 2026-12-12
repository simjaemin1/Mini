#!/bin/bash
# 대조: 되돌림(T2044_WELCOME_ONCE=0 = 옛 코드와 같은 길) 으로 같은 probe 15 + 15 — 이 상자에서 옛 길이 몇 번 서는지
cd /home/user/Mini-wb; D=계측/T2044_2026-12-11; export LIB_PORT_HOLD_MS=7200000 T2044_WELCOME_ONCE=0
while [ ! -f $D/probe2.done ]; do sleep 20; done
mkdir -p $D/probe_old/a $D/probe_old/b
[ -f $D/pold_a.done ] || { PROBE_N=15 PROBE_OUT=$D/probe_old/a node 계측/T2020_2026-12-09/lack-probe.js > $D/probe_old/a.log 2>&1; touch $D/pold_a.done; echo "[chainF] pold_a 끝 $(date -u +%H:%M)" >> $D/PROGRESS.md; }
[ -f $D/pold_b.done ] || { PROBE_N=15 PROBE_OUT=$D/probe_old/b node 계측/T2020_2026-12-09/lack-probe2.js > $D/probe_old/b.log 2>&1; touch $D/pold_b.done; echo "[chainF] pold_b 끝 $(date -u +%H:%M)" >> $D/PROGRESS.md; }
touch $D/chainF.done
