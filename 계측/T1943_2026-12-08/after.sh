#!/bin/bash
R=/home/user/t1933
until grep -q ALLDONE $R/seq43.log; do sleep 15; done
bash $R/tools/seq43c.sh "p43 T1467_STILL=0"
