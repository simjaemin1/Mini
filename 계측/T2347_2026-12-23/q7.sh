export HOOKS="--require /tmp/w/retcap.js --require /tmp/w/dayhash.js --require /home/user/Mini/scripts/phase-pin.js" P=/tmp/w/pair986.sh S=/tmp/w/slow1043.sh
$S kfix s 0 FIX=2 & DAYS=14 $P u2f w T1299_PHASE_HOUR=0 RETCAP=1 FIX=2 T1422_LEISURE=idle & wait
echo ok > /tmp/w/q7.done
