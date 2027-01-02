for i in 1 2 3 4; do for c in new main; do
 [ $c = new ] && R=/home/user/Mini || R=/home/user/w/maintree
 cd $R; JS=계측/T2503_2027-01-02/guest103.js G=광산4,임업2,임업1 CAP=1.7 bash 계측/T2503_2027-01-02/run.sh s$c$i /home/user/w/win.db 319 </dev/null >/home/user/w/s$c$i.log 2>&1
 rm -f /home/user/t2503/run-s$c$i/*.db
done; done
