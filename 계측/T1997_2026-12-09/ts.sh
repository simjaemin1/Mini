#!/bin/bash
# ts.sh <label> — test-emptystart 줄마다 시작부터 초
s=$(date +%s.%N); timeout 900 node scripts/test-emptystart.js 2>&1 | while IFS= read -r l; do n=$(date +%s.%N); printf "%7.2f %s\n" $(echo "$n - $s" | bc) "$l"; done > /root/t1997/logs/emptystart-$1.log
grep -E "기동|입장했다|건 중|PASS|FAIL" /root/t1997/logs/emptystart-$1.log | head -12
