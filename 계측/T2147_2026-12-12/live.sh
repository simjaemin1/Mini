cd /home/user/Mini
for arm in on; do
  rm -rf /dev/shm/t2147/live; mkdir -p /dev/shm/t2147/live; tar xzf /mnt/project-files/worlds/T1879/live-d100b.tgz -C /dev/shm/t2147/live
  if [ $arm = on ]; then export T2147_HANBANDO_NORMALS=1; else unset T2147_HANBANDO_NORMALS; fi
  s=$(date +%s); VILLAGE_DAY_MS=1440000 T1517_WAR_SNAP=0 T2128_LIVE_MIN=40 TMPDIR=/dev/shm/t2147 timeout 3300 node 계측/T2136_2026-12-12/live-run.js /dev/shm/t2147/live /home/user/t2147/live-$arm > /home/user/t2147/live-$arm.run.log 2>&1
  echo "$arm rc=$? $(( $(date +%s)-s ))s" >> /home/user/t2147/live.sum
  tail -c 200000 /dev/shm/t2147/live/live.log > /dev/shm/t2147/live-$arm.zone.tail 2>/dev/null
done
echo LIVEDONE >> /home/user/t2147/live.sum
