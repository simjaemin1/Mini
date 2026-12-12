for t in e2e-cold e2e-thirst e2e-ui; do
  for side in main on; do
    if [ $side = main ]; then d=/dev/shm/t2136-main; else d=/home/user/Mini; fi
    s=$(date +%s); (cd $d && TMPDIR=/dev/shm/t2136 timeout 1800 node scripts/$t.js > /home/user/t2136/$t-$side.log 2>&1); rc=$?
    echo "$t $side rc=$rc $(( $(date +%s)-s ))s $(grep -a -E '=== .*PASS' /home/user/t2136/$t-$side.log | tail -1)" >> /home/user/t2136/e2e.sum
  done
done
echo E2EDONE >> /home/user/t2136/e2e.sum
