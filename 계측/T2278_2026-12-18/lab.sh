#!/bin/bash
# T2278 랩 fp200 — main ↔ 가지(끔) 세 시드 · 그 뒤 core · srv(T2271 tests.sh 꼴)
O=/tmp/t2278/lab; mkdir -p $O
for s in 1020 7 42; do
  for t in main br; do
    [ $t = main ] && R=/home/user/mainwt || R=/home/user/Mini
    (cd $R && unset T2015_PICK_NOCAP T2278_PICK_NOFLOOR NODE_OPTIONS; T1420_EQ=1 T1420_FP=$O/fp-$t-$s.json node scripts/t17-metrics.js 200 $s > $O/lab-$t-$s.txt 2>&1; echo "rc=$?" >> $O/lab-$t-$s.txt)
  done
  (cd /home/user/Mini && node scripts/lib-eq-lab.js cmp $O/fp-main-$s.json $O/fp-br-$s.json > $O/cmp-$s.txt 2>&1; echo "rc=$?" >> $O/cmp-$s.txt)
done
echo done > $O/lab.done
cd /home/user/Mini
bash scripts/run-regress.sh -j 2 $(node scripts/ci-class.js --core) > /tmp/t2278/core.log 2>&1; echo "rc=$?" >> /tmp/t2278/core.log
bash scripts/run-regress.sh $(node scripts/ci-class.js --srv) > /tmp/t2278/srv.log 2>&1; echo "rc=$?" >> /tmp/t2278/srv.log
echo done > /tmp/t2278/tests.done
