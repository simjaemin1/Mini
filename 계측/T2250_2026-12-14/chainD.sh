cd /home/user/Mini-fw
rm -rf /tmp/t2250-cold-now && timeout 1500 node 계측/T2250_2026-12-14/night3.js --day 691 --base /tmp/t2250-base691.db --guests 광산1@가장자리 --at 68667,65801 --outdir /tmp/t2250-cold-now --cap 18 > /tmp/t2250-cold-now.log 2>&1
sleep 5
rm -rf /tmp/t2250-cold-nrm && T2147_HANBANDO_NORMALS=1 timeout 1500 node 계측/T2250_2026-12-14/night3.js --day 691 --base /tmp/t2250-base691.db --guests 광산1@가장자리 --at 68667,65801 --outdir /tmp/t2250-cold-nrm --cap 18 > /tmp/t2250-cold-nrm.log 2>&1
echo DONE
