#!/bin/bash
# T2235 — $1 시드 · $2 off|ga|na · $3 포트 바탕 · form.json 판틀 400날 + t2143 관찰기
S=$1; ARM=$2; P=$3; T=s$S-$ARM
cd /home/user/bg
unset T2149_DECL_READS_ALL T2149_DEF_AS_READ
[ "$ARM" = ga ] && export T2149_DECL_READS_ALL=1
[ "$ARM" = na ] && export T2149_DEF_AS_READ=1
mkdir -p /tmp/t2235/obs-$T
export T2143_OUT=/tmp/t2235/obs-$T T577_PORT_BASE=$P
export NODE_OPTIONS="--require /home/user/bg/계측/T2143_2026-12-12/t2143-hook.cjs"
node scripts/server-baseline-check.js 계측/서버기준선_2026-12-13_form.json --vclock --plan $S:400 > /tmp/t2235/$T.log 2>&1
echo "rc=$? DONE" >> /tmp/t2235/$T.log
