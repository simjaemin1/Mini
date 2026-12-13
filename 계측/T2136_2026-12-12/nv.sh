cd /home/user/Mini
for arm in on off; do
  rm -f /dev/shm/t2136/nv-$arm.db*
  if [ $arm = off ]; then export T2128_NPC_OUT_COLD=0 T2117_VILLAGE_HEARTH_FUEL=0; else unset T2128_NPC_OUT_COLD T2117_VILLAGE_HEARTH_FUEL; fi
  s=$(date +%s); timeout 2400 node --experimental-sqlite 계측/T2117_2026-12-12/night-vil.js /dev/shm/t2136/nv-$arm.db 계측/T2136_2026-12-12/nv-$arm.json > /home/user/t2136/nv-$arm.log 2>&1
  echo "$arm rc=$? $(( $(date +%s)-s ))s" >> /home/user/t2136/nv.sum
done
echo NVDONE >> /home/user/t2136/nv.sum
