#!/bin/bash
cd /home/user/Mini-wb; D=계측/T1993_2026-12-09
bash $D/runjobs.sh jobs.txt
bash $D/gates.sh core
bash $D/gates.sh rest
touch $D/chain.done
