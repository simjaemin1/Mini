#!/bin/bash
# 랩 fp200 — main ↔ 가지(끔) 세 시드 + 번들 --check
O=/tmp/t2271/lab
for s in 1020 7 42; do
  for t in main br; do
    [ $t = main ] && R=/dev/shm/main || R=/home/user/Mini
    (cd $R && unset T2015_PICK_NOCAP NODE_OPTIONS; T1420_EQ=1 T1420_FP=$O/fp-$t-$s.json node scripts/t17-metrics.js 200 $s > $O/lab-$t-$s.txt 2>&1; echo "rc=$?" >> $O/lab-$t-$s.txt)
  done
done
(cd /home/user/Mini && node sim/build-econ-bundle.js --check > $O/bundle-check.txt 2>&1; echo "rc=$?" >> $O/bundle-check.txt)
echo done > $O/lab.done
