# fp.sh <tree> <tag> <seed>
cd $1; env -u T1929_FAMINE_MF T1420_EQ=1 T1420_FP=/tmp/t1929/fp-$2-$3.json node scripts/t17-metrics.js 200 $3 > /tmp/t1929/fp-$2-$3.log 2>&1; echo "EXIT $?" >> /tmp/t1929/fp-$2-$3.log
