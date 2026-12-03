#!/bin/bash
# usage: outrun.sh <tree> <outdir> name...   (이미 결과 있으면 건너뜀 · 하네스마다 timeout 900)
tree=$1; out=$2; shift 2; cd $tree
for n in "$@"; do b=${n%.js}; [ -f $out/$b.rc ] && continue
 t0=$(date +%s); timeout 900 node scripts/$n > $out/$b.txt 2>&1; rc=$?; echo "$rc $(( $(date +%s)-t0 ))s" > $out/$b.rc; done
