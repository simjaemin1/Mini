#!/bin/bash
# usage: base.sh <name> <portbase> [env...]
cd /home/user/Mini-wb; N=$1; P=$2; shift 2
env "$@" T577_PORT_BASE=$P node scripts/server-baseline-check.js 계측/서버기준선_2026-12-09_famine.json --vclock --plan 1020:400 > 계측/T1993_2026-12-09/base_$N.txt 2>&1
echo "rc=$?" >> 계측/T1993_2026-12-09/base_$N.txt; touch 계측/T1993_2026-12-09/done_base_$N
