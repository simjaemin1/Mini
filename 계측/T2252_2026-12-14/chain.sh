cd /home/user/Mini-fw
rm -rf /tmp/t2252-n && timeout 1500 node 계측/T2252_2026-12-14/night3.js --day 691 --base /tmp/t2250-base691.db --guests 광산4,어촌1,임업2 --outdir /tmp/t2252-n --cap 18 > /tmp/t2252-n.log 2>&1
sleep 5
rm -rf /tmp/t2252-w && timeout 3900 node 계측/T2252_2026-12-14/night3.js --day 691 --base /tmp/t2250-base691.db --guests 광산1@가장자리 --at 68667,65801 --wake-after 30 --outdir /tmp/t2252-w --cap 58 > /tmp/t2252-w.log 2>&1
echo DONE
