cd /home/user/t2257b
rm -rf /tmp/t2257-nb && timeout 1500 node 계측/T2257_2026-12-14/night3.js --day 691 --base /tmp/t2250-base691.db --guests 임업2 --outdir /tmp/t2257-nb --cap 18 > /tmp/t2257-nb.log 2>&1
sleep 5
cd /home/user/Mini-fw
rm -rf /tmp/t2257-n2 && timeout 1500 node 계측/T2257_2026-12-14/night3.js --day 691 --base /tmp/t2250-base691.db --guests 임업2 --outdir /tmp/t2257-n2 --cap 18 > /tmp/t2257-n2.log 2>&1
echo DONE
