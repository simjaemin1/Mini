#!/bin/bash
# run.sh <tag> <portbase> <args for server-baseline-check...> -- [env...]  — 관찰기 obs20 를 실은 서버 기준선 판
TAG=$1; PB=$2; shift 2; A=(); while [ $# -gt 0 ] && [ "$1" != "--" ]; do A+=("$1"); shift; done; [ "$1" == "--" ] && shift
cd /home/user/Mini; s=$(date +%s)
env OBS20_ROOT=/home/user/Mini OBS20_OUT=/home/user/t1920/$TAG.json T577_PORT_BASE=$PB NODE_OPTIONS="--require /home/user/t1920/obs20.cjs" "$@" node scripts/server-baseline-check.js "${A[@]}" > /home/user/t1920/$TAG.txt 2>&1
echo "done $? $(( $(date +%s)-s ))s $(grep -o '판 /tmp/sbc-[A-Za-z0-9]*' /home/user/t1920/$TAG.txt | head -1)" > /home/user/t1920/$TAG.done
