#!/usr/bin/env bash
# 표 한 장(계측/T1559_2026-12-03/표.tsv): 하네스 · 구분 · 판정 · 판 수 · 걸린 초 · 주인 세션 감(머리 줄의 T 번호) · T1525 전판
set -u; cd /home/user/Mini || exit 2
D=계측/T1559_2026-12-03; W=/tmp/t1559/done
owner(){ f=scripts/$1; [ -f "$f" ] || { echo "?"; return; }; sed -n 1,15p "$f" | grep -o '\bT[0-9]\{3,4\}\b' | sort -u | head -4 | tr '\n' ' '; }
# T1525 전판(batch/stall-owner-1129 보고 과제 4): 혼자도 빨강 13 · -j4 만 빨강 5(+ hunt-vis 2배 부하) · 나머지 초록
full(){ case " $1 " in *" test-t1399-tok.js "*|*" test-t1415-wakeq.js "*|*" test-vil-fast.js "*|*" test-moment-lot.js "*|*" test-t1243-farm-on.js "*|*" test-t1433-terr-rows.js "*|*" test-village-boot-mem.js "*|*" test-onb-blackbox.js "*|*" test-bundle-blackbox.js "*|*" test-lab-mining.js "*|*" test-t1322-verify-night.js "*|*" test-lab-diverge-ctl.js "*|*" e2e-membership.js ") echo "혼자도 빨강";; *" test-t1405-leave-rare.js "*|*" test-tick-slicer.js "*|*" test-t1471-land-fit.js "*|*" e2e-winter.js "*|*" e2e-zone-cross.js "*) echo "-j4 만 빨강";; *" test-hunt-vis.js "*) echo "2배 부하만 빨강";; *) echo "초록";; esac; }
{
echo -e "하네스\t구분\t판정\t판수\t초\t주인 세션 감(머리 줄 T 번호)\tT1525 전판"
while read -r h; do k=${h%.js}
  r=0; g=0; secs=""
  for i in 1 2 3; do f=$W/nine_${k}_r$i; [ -f $f ] || continue; grep -q "rc=0 " $f && g=$((g+1)) || r=$((r+1)); secs="$secs$(grep -o 'sec=[0-9]*' $f | cut -d= -f2) "; done
  if [ $r -eq 3 ]; then v="늘 빨강 3/3"; elif [ $r -eq 0 ]; then v="초록 0/3"; else v="흔들림 $r/3"; fi
  echo -e "$h\t새 9\t$v\t3\t${secs% }\t$(owner $h)\t$(full $h)"
done < $D/nine.txt
cat 계측/T1525_2026-11-28/sweep_판정잃은43.txt 계측/T1525_2026-11-28/sweep_안돈48.txt | while read -r h; do k=${h%.js}; f=$W/unseen_$k
  l=$(cat $f); rc=$(echo "$l" | grep -o 'rc=[0-9]*' | cut -d= -f2); s=$(echo "$l" | grep -o 'sec=[0-9]*' | cut -d= -f2)
  case $rc in 0) v=초록;; 124) v="시간 넘김";; *) v=빨강;; esac
  echo -e "$h\t못 본 91\t$v\t1\t$s\t$(owner $h)\t$(full $h)"
done
} > $D/표.tsv
cut -f2,3 $D/표.tsv | sort | uniq -c
