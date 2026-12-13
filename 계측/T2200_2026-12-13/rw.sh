# 뜬 세계(w.db · 51 마을)에서 켬 원자 저장 → 죽임 → 켬 다시 뜸 · 집합 같은가
D=/tmp/t2200rw; rm -rf $D; mkdir -p $D; for s in "" -wal -shm; do [ -f /root/t2089/wk/w.db$s ] && cp /root/t2089/wk/w.db$s $D/w.db$s; done
cd /home/user/dist
for m in s b; do
  mode=save; [ $m = b ] && mode=boot
  s0=$(date +%s.%N)
  env ZONE_ID=hanbando PORT=41900 DB_PATH=$D/w.db CENTRAL_URL=http://localhost:1 CENTRAL_SECRET=t2200 T2200_SNAP_NO_REACH=1 T2200_OUT=$D/$m.json T2200_MODE=$mode NODE_OPTIONS="--require /home/user/t2200-logs/hook.js" timeout 900 node server/zone.js > $D/$m.log 2>&1
  echo "$m rc=$? $(echo "$(date +%s.%N) - $s0" | bc)s"
done
