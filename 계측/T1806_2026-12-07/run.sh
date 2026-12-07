#!/usr/bin/env bash
cd /home/user/wt
a=$1; R=/var/tmp/t1789/$a; rm -rf $R; mkdir -p $R
unset T1698_WALK_CARRY T1773_MARKET_LEAVE T1801_PROBE
case $a in on*) export T1773_MARKET_LEAVE=1;; esac; case $a in onp*) export T1801_PROBE=1;; esac
export T1503_CLOSE_SLICE=1 RAW=$R T1627_NO_SIDE=1 TMO=110m T1693_EAR=$R/ear T1693_COMPOSE=1 T1789_OBS=$R/obs.jsonl T1611_REQ="/home/user/wt/scripts/t1693-ear.js --require /home/user/wt/scripts/t1789-obs.js"
VC=1 bash scripts/t1611-run.sh 1020 60
