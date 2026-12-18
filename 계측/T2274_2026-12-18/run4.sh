# T2274 — live-d100b 실제 시계 한 밤 · 팔(off · on) × 두 번 · 하나씩(실제 시계라 CPU 다툼 피함)
#   bash run4.sh off:1 on:1 off:2 on:2 · 몸 날 +592(날 100 → 692 · 끔 · 켬 둘 다 가장 추운 밤 날 692 · tempAt 로 확인) · 32분
cd /home/user/Mini
for x in "$@"; do arm=${x%%:*}; k=${x##*:}; D=/dev/shm/t2274/live-$arm-$k; rm -rf $D; mkdir -p $D; tar xzf /mnt/project-files/worlds/T1879/live-d100b.tgz -C $D
  E=""; [ $arm = on ] && E="T2147_HANBANDO_NORMALS=1"
  env $E VILLAGE_DAY_MS=1440000 T1517_WAR_SNAP=0 T2128_DAY_ADD=592 T2128_LIVE_MIN=32 TMPDIR=/dev/shm/t2274 node 계측/T2274_2026-12-18/live-run.js $D /dev/shm/t2274/who-$arm-$k > /home/user/t2274/run-$arm-$k.out 2>&1
  b=$(ls -S /dev/shm/t2274/who-$arm-$k.*.json 2>/dev/null | head -1); [ -n "$b" ] && cp $b /home/user/t2274/who-$arm-$k.json; grep -a 'T2147\|평년\|기후' $D/live.log | head -5 > /home/user/t2274/clim-$arm-$k.txt; cp $D/live.log /home/user/t2274/live-$arm-$k.log 2>/dev/null; rm -rf $D; done
echo done > /home/user/t2274/live.done
