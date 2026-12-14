cd /home/user/Mini-wb
D=계측/T2065_2026-12-11/gates
T1529_WELCOME_BOX=0 T2044_WELCOME_ONCE=0 bash scripts/run-regress.sh -j 1 test-route-persist.js > $D/rp_off2.txt 2>&1
T1529_WELCOME_BOX=0 bash scripts/run-regress.sh -j 1 test-route-persist.js > $D/rp_boxoff.txt 2>&1
bash scripts/run-regress.sh -j 1 test-route-persist.js > $D/rp_on3.txt 2>&1
touch $D/rp2.done
