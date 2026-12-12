#!/bin/bash
# usage: base.sh <name> <portbase> [env...]
cd /home/user/Mini-wb; N=$1; P=$2; shift 2; D=계측/T2020_2026-12-09
env "$@" T577_PORT_BASE=$P node scripts/server-baseline-check.js 계측/서버기준선_2026-12-09_dry.json --vclock --plan 1020:400 > $D/base_$N.txt 2>&1
echo "rc=$?" >> $D/base_$N.txt; touch $D/done_base_$N
