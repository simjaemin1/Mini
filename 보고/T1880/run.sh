#!/bin/bash
# T1880 라이브 꼴 30날(T1864 ㉮ 판틀 · T577_BODY=1 · 몸 무제한 · 가상 시계 · 1020) + 나무 바탕 일곱 + ㉲ 다섯 + 관찰기
cd /home/user/Mini
env T1617_WOOD_DAY=2 T1642_WOOD_SHARE=1 T1650_WOOD_VALUE=1 T1135_FUEL_EQ=1 T1135_REGROW_K=32 T1107_REGROW_K=32 T1710_FUEL_FOREST=1 \
  T1734_CUT_CAP=1 T1741_CUT_MATURE=1 T1746_SAPLING_VALUE=1 T1725_WOOD_NEED=1 T1828_SAP_FUTURE=1 \
  NODE_OPTIONS="--require /home/user/Mini/scripts/t745-vclock.js --require /tmp/t1880/obs80.cjs" OBS80_OUT=/tmp/t1880/on.jsonl \
  T577_BODY=1 T577_PORT_BASE=46000 T577_DIR=/tmp/t1880/run node scripts/t577-server-run.js 30 1020 > /tmp/t1880/on.log 2>&1
echo "RC=$?" >> /tmp/t1880/on.log
