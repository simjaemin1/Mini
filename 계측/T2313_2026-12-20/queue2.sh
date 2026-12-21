# T2313 줄 2(첫 줄이 날 249 에 OOM 을 맞은 뒤) — 판 폴더를 /dev/shm(메모리 몫) 대신 디스크(/home/user/runs)에 두고 /dev/shm 에는 심볼릭만.
#   7 끔·켬 끝 → 42 끔·켬 400날 → 1020 두 팔 날 400 → 731 이어 돎(전쟁 관찰기 덧)
H=/home/user/Mini/계측/T2313_2026-12-20; R=/home/user/runs; mkdir -p $R
until [ -f /dev/shm/t2313-7-off/done ] && [ -f /dev/shm/t2313-7-on/done ]; do sleep 30; done
echo "seed 7 done $(date -u +%T)"; rm -rf /dev/shm/t2313-7-*/run/ck /dev/shm/t2313-7-*/run/w.db* /dev/shm/t2313-7-*/tmp
for a in off on; do mkdir -p $R/t2313-42-$a; ln -sfn $R/t2313-42-$a /dev/shm/t2313-42-$a; setsid bash $H/run13.sh 42 $a 400 100,200,300 > /dev/shm/log-42-$a.txt 2>&1 < /dev/null & done
until [ -f /dev/shm/t2313-42-off/done ] && [ -f /dev/shm/t2313-42-on/done ]; do sleep 30; done
echo "seed 42 done $(date -u +%T)"; rm -rf $R/t2313-42-*/run/ck $R/t2313-42-*/run/w.db* $R/t2313-42-*/tmp
for a in off on; do D=/dev/shm/t2313-1020-$a; ln -sfn /home/user/shmsave/t2313-1020-$a $D
  node -e '
const fs=require("fs"),f=process.argv[1],D=process.argv[2],H=process.argv[3],p=JSON.parse(fs.readFileSync(f));
if(!/war-hook/.test(p.env.NODE_OPTIONS||"")) p.env.NODE_OPTIONS="--require "+H+"/war-hook.cjs "+(p.env.NODE_OPTIONS||"");
p.env.T2313_WAR=D+"/obs/war"; p.tries=0; p.done=false; fs.writeFileSync(f,JSON.stringify(p,null,1)); console.log("resume",p.ck)' $D/run/progress.json $D $H
  setsid bash $H/run13.sh 1020 $a 731 > /dev/shm/log-1020-$a-b.txt 2>&1 < /dev/null &
done
echo "1020 resumed $(date -u +%T)"
