#!/bin/bash
/root/t2103/at2.sh 04:41:41 w30 /home/user/dist RUN_CAP_MIN=4
/root/t2103/at2.sh 04:59:30 fix /home/user/t2121fix RUN_CAP_MIN=14 RUN_CLOSES=1 RUN_AFTER2=150
echo ALLDONE >> /root/t2103/chain5.done
