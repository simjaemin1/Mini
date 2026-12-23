export HOOKS="--require /tmp/w/dayhash.js"; P=/tmp/w/pair986.sh; rm -f /tmp/w/q2.done
ph(){ T=$1; H=$2; shift 2; HOOKS="--require /tmp/w/dayhash.js --require /home/user/Mini/scripts/phase-pin.js" $P $T w T1299_PHASE_HOUR=$H "$@"; }
$P vi v T1422_LEISURE=idle & ph h02i 2 T1422_LEISURE=idle & wait
ph h17i 17 T1422_LEISURE=idle & ph h09i 9 T1422_LEISURE=idle & wait
ph h02 2 & ph h17 17 & wait
echo ok > /tmp/w/q2.done
