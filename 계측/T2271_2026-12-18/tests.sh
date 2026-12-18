#!/bin/bash
O=/tmp/t2271; while [ ! -f $O/lab/lab.done ]; do sleep 20; done
cd /home/user/Mini
bash scripts/run-regress.sh -j 2 $(node scripts/ci-class.js --core) > $O/core.log 2>&1; echo "rc=$?" >> $O/core.log
bash scripts/run-regress.sh $(node scripts/ci-class.js --srv) > $O/srv.log 2>&1; echo "rc=$?" >> $O/srv.log
echo done > $O/tests.done
