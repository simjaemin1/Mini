#!/bin/bash
R=/home/user/Mini/계측/T1759_2026-12-07/run.sh
case $1 in old) TAG=old WT=/tmp/old1759 bash $R fp200 1020;; new) TAG=new bash $R fp200 1020;; knob) TAG=knob KENV="T1759_K_FOOD_NOW=1" bash $R fp200 1020;; food) TAG=food KENV="T1753_K_NOW=food" bash $R fp200 1020;; *) bash $R "$@";; esac
echo "$(date +%H:%M) $*" >> /tmp/t1759/done.txt
