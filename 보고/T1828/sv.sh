cd /tmp/t1828wt
B="LAB_SEEDCACHE=/tmp/t1642/seedcache.json T1617_WOOD_DAY=2 T1642_WOOD_SHARE=1 T1650_WOOD_VALUE=1 T1135_FUEL_EQ=1 T1135_REGROW_K=32 T1107_REGROW_K=32 T1710_FUEL_FOREST=1 T1734_CUT_CAP=1 T1741_CUT_MATURE=1 T1746_SAPLING_VALUE=1 T1725_WOOD_NEED=1 T1828_SAP_FUTURE=1 T1420_EQ=1 T1420_ALLOW_STALE=1 T1420_FP_FROM=1886 T1420_FP_TO=1945"
s=$(date +%s)
env $B T1420_LOAD=/mnt/project-files/worlds/T1744/lab-hanbando-1020-d1825.v8.gz T1420_SAVE_AT=1885 T1420_SAVE_DIR=/tmp/t1828/sv T1420_FP=/tmp/t1828/sv/fpA.json node scripts/t17-metrics.js 120 1020 > /tmp/t1828/sv/A.out 2>&1
env $B T1420_LOAD=/tmp/t1828/sv/lab-hanbando-1020-d1885.v8.gz T1420_FP=/tmp/t1828/sv/fpB.json node scripts/t17-metrics.js 60 1020 > /tmp/t1828/sv/B.out 2>&1
echo "done $(( $(date +%s)-s ))s" > /tmp/t1828/sv/done
