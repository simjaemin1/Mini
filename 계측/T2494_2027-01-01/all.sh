R=/home/user/Mini/계측/T2478_2026-12-31/run78.sh; O=/home/user/w/out1; export WALK=1 FILL=1; cd /home/user/w
t(){ date +%T; bash $R $O /home/user/w/old.js "$@"; }
t winter_0 win.db 318.6; t winter_1 snap/win/k1.db 319.1; t winter_2 snap/win/k2.db 320.1
t autumn_0 aut.db 239.6; t autumn_1 snap/aut/k1.db 241.1; t autumn_2 snap/aut/k2.db 242.1
t summer_0 sum.db 99.6; t summer_1 snap/sum/k1.db 101.1; t summer_2 snap/sum/k2.db 102.1
FILL= t spring_0 none 0; t spring_1 snap/spr/k1.db 1.1; t spring_2 snap/spr/k2.db 2.1
echo done; date +%T
