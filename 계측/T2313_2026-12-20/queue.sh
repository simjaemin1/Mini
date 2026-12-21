# T2313 줄 — 1020 두 팔이 날 400 에서 멈추면 → 7 끔·켬 400날 → 42 끔·켬 400날 → 1020 두 팔 날 400 → 731 이어 돎(전쟁 관찰기 덧 붙여)
H=/home/user/Mini/계측/T2313_2026-12-20
until grep -q stopped /dev/shm/stop-1020-off.txt && grep -q stopped /dev/shm/stop-1020-on.txt; do sleep 20; done
for S in 7 42; do
  for a in off on; do setsid bash $H/run13.sh $S $a 400 100,200,300 > /dev/shm/log-$S-$a.txt 2>&1 < /dev/null & done
  until [ -f /dev/shm/t2313-$S-off/done ] && [ -f /dev/shm/t2313-$S-on/done ]; do sleep 30; done
  echo "seed $S done $(date -u +%T)"
  rm -rf /dev/shm/t2313-$S-*/run/ck /dev/shm/t2313-$S-*/run/w.db* /dev/shm/t2313-$S-*/tmp
done
for a in off on; do D=/dev/shm/t2313-1020-$a
  node -e '
const fs=require("fs"),f=process.argv[1],D=process.argv[2],H=process.argv[3],p=JSON.parse(fs.readFileSync(f));
if(!/war-hook/.test(p.env.NODE_OPTIONS||"")) p.env.NODE_OPTIONS="--require "+H+"/war-hook.cjs "+(p.env.NODE_OPTIONS||"");
p.env.T2313_WAR=D+"/obs/war"; p.tries=0; fs.writeFileSync(f,JSON.stringify(p,null,1)); console.log("resume",a=p.ck)' $D/run/progress.json $D $H
  setsid bash $H/run13.sh 1020 $a 731 > /dev/shm/log-1020-$a-b.txt 2>&1 < /dev/null &
done
echo "1020 resumed $(date -u +%T)"
