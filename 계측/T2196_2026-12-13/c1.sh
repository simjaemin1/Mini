#!/bin/bash
/root/t2103/at2.sh 00:00:00 c1 /home/user/dist RUN_HOOK2=/root/t2176/t2176-hook.cjs RUN_CAP_MIN=20 RUN_CLOSES=4 RUN_AFTER2=200 LOC_ENV='{"T2176_SHM":"1","T2128_NPC_OUT_COLD":"0"}'
echo DONE > /root/t2176/c1.done
