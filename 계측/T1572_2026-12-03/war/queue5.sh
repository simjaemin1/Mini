#!/usr/bin/env bash
# 옛 나무(T1552 가지 batch/save-on-1202 · 43be986f)에서 같은 판 둘 — 날 경계 끊기 40 이 이 가지에서 60날에 갈리는 게 새 것인지(옛 나무에선 61날까지 같았다)
H=$(cd "$(dirname "$0")" && pwd); W="ENABLE_BANDITS=0 WAR_FIXTURE=assault WAR_FIXTURE_DAY=40 T1548_FIX_ONCE=1"
export T1572_ROOT=/tmp/claude-0/-home-claude/ace4c34c-a8d7-54d6-9e36-d0dcfe9c2435/scratchpad/mini T1572_OUT=/tmp/t1572-old
mkdir -p $T1572_OUT
bash $H/job.sh uWo 70 - - $W
bash $H/job.sh cD40o 70 40 - $W
echo done > $T1572_OUT/q5.done
