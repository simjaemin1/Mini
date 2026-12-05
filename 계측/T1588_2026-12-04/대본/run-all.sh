#!/bin/bash
# T1588 열 판 — 동시 3 · 판마다 끝나면 저장소에 커밋·푸시(flock) · 끝에 ALL.done
R=/home/user/Mini; HERE=$R/계측/T1588_2026-12-04; PAN=$HERE/판
S=/tmp/claude-0/s/551284230619/scratchpad/t1588
mkdir -p $S $PAN; export S PAN
LOCK=$S/git.lock
one() {
  t=$1
  bash $HERE/대본/runc.sh $t 1020 200
  echo "$t $(date +%H:%M:%S)" >> $PAN/done.txt
  ( flock 9
    cd $R && git add 계측/T1588_2026-12-04 && git commit -q -m "진행 — T1588 판 $t" && git push -q origin batch/pre-nine-1203 || echo "[$t] git 실패 $(date +%T)" >> $S/git.log
  ) 9>$LOCK
}
export -f one; export R HERE
# 느린 판(전부 켬)이 먼저 들도록 순서: all9 와 빼기 판 → 홑 판 → off
printf '%s\n' all9 no1195 no1243 no1432 no1393 no1331 noclk only1195 only1243 off | xargs -P 3 -I{} bash -c 'one {}'
touch $PAN/ALL.done
( flock 9; cd $R && git add 계측/T1588_2026-12-04 && git commit -q -m "진행 — T1588 전판 끝" && git push -q origin batch/pre-nine-1203 || echo "[ALL] git 실패" >> $S/git.log ) 9>$LOCK
