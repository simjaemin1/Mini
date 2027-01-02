for t in main1 new1 new2 main2; do c=${t%?}
 [ $c = new ] && R=/home/user/Mini || R=/home/user/w/maintree
 cd $R; JS=계측/T2503_2027-01-02/guest103q.js G=광산4,임업2,임업1 CAP=1.7 bash 계측/T2503_2027-01-02/run.sh s$t$t /home/user/w/win.db 319 </dev/null >/home/user/w/s$t.log 2>&1
 rm -f /home/user/t2503/run-s$t$t/*.db
done
