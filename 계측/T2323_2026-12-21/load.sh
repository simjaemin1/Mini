#!/bin/bash
# 짐 판: 길 a = village-view, 길 b = war-world, 길 c = e2e-ui (나란히 · 판 i)
cd /home/user/Mini; i=$1
unshare -n bash -c "python3 /tmp/loup.py >/dev/null && export LIB_PORT_DIR=/tmp/lp-a && node scripts/e2e-village-view.js" > /tmp/t23/vv-load-$i.log 2>&1 & A=$!
unshare -n bash -c "python3 /tmp/loup.py >/dev/null && export LIB_PORT_DIR=/tmp/lp-b && node scripts/test-war-world.js" > /tmp/t23/ww-load-$i.log 2>&1 & B=$!
unshare -n bash -c "python3 /tmp/loup.py >/dev/null && export LIB_PORT_DIR=/tmp/lp-c && node scripts/e2e-ui.js" > /tmp/t23/ui-load-$i.log 2>&1 & C=$!
wait $A; echo "vv $? ww?"; wait $B; echo "ww $?"; wait $C; echo "ui $?"
