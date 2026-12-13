cd /home/user/Mini
for arm in on; do
  rm -f /dev/shm/t2147/nv-$arm.db*
  if [ $arm = on ]; then export T2147_HANBANDO_NORMALS=1; else unset T2147_HANBANDO_NORMALS; fi
  s=$(date +%s); timeout 2400 node --experimental-sqlite 계측/T2117_2026-12-12/night-vil.js /dev/shm/t2147/nv-$arm.db 계측/T2147_2026-12-12/nv-$arm.json > /home/user/t2147/nv-$arm.log 2>&1
  echo "$arm rc=$? $(( $(date +%s)-s ))s" >> /home/user/t2147/nv.sum
done
echo NVDONE >> /home/user/t2147/nv.sum
