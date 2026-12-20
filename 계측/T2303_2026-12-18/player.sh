cd /home/user/Mini
rm -f /home/user/t2303/player.done
for arm in on off; do
  if [ $arm = off ]; then E="T2147_HANBANDO_NORMALS=0"; else E=""; fi
  rm -rf /home/user/t2303/pn-$arm; env $E timeout 1800 node 계측/T2303_2026-12-18/night3.js --day 691 --base /home/user/t2303/base691.db --guests 광산4,광산1@가장자리 --at 68667,65801 --outdir /home/user/t2303/pn-$arm --cap 20 > /home/user/t2303/pn-$arm.log 2>&1
  echo "night $arm $?" >> /home/user/t2303/player.res; sleep 5
done
for arm in on off; do
  if [ $arm = off ]; then E="T2147_HANBANDO_NORMALS=0"; else E=""; fi
  rm -rf /home/user/t2303/pd-$arm; env $E timeout 1200 node 계측/T2303_2026-12-18/night3.js --day 523 --base /home/user/t2303/base523.db --enter 0.29 --guests 광산4,광산4@걷기 --outdir /home/user/t2303/pd-$arm --cap 7 > /home/user/t2303/pd-$arm.log 2>&1
  echo "day $arm $?" >> /home/user/t2303/player.res; sleep 5
done
echo done > /home/user/t2303/player.done
