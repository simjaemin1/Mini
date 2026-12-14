#!/usr/bin/env bash
# T1875 랩 뜬 세계 다섯 해 — arm.sh <시드> <a|b|m|n>  (a = =0 · b = 켬 · m = =0 + 가짜 숯 · n = =0 + 가짜 쌀 40)
S=$1; A=$2; L=/home/user/t1875/lab; cd /home/user/Mini
ENVS="T1420_EQ=1 T1420_LOAD=$L/lab-hanbando-$S-d800.v8.gz T1875_OUT=$L/$S-$A.json"
case $A in a) X="T1815_FORGE_FIRE_ONCE=0";; b) X="T1815_FORGE_FIRE_ONCE=1";; m) X="T1815_FORGE_FIRE_ONCE=0 T1875_FAKE=char";; m2) X="T1815_FORGE_FIRE_ONCE=0 T1875_FAKE=char2";; n) X="T1815_FORGE_FIRE_ONCE=0 T1875_FAKE=rice";; esac
env $ENVS $X node -r $L/t1875-lab.cjs scripts/t17-metrics.js 1825 $S > $L/$S-$A.log 2>&1
