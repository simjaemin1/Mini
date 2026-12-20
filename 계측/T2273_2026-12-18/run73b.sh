# T2273 판 다시(상자가 다시 켜져 /dev/shm 판이 지워진 뒤) — 줄기 하나를 날 400 까지 돌려 Ⓐ · Ⓑ 로 가름(PM 12-18: Ⓑ = 날 400 체크포인트에서 ㉯ 한도로 이어 돎)
#   Ⓐ = run73.sh a 그대로(㉣ + T2259_SEED_ALL=1 · 날 0 → 760)
#   Ⓑ = Ⓐ 의 날 400 체크포인트 · obs 를 복사해 env 에 T2273_SEED_FROM_STORE=1 + 관찰 길 t2273a → t2273b 로 고쳐 --resume
#   체크포인트(ck)는 마디가 끝날 때마다 /mnt/project-files/T2273/<팔>/ck.tgz 로 떠 둠(상자가 다시 켜지면 거기서 풀어 --resume)
set -u; H=/home/user/Mini/계측/T2273_2026-12-18; P=/mnt/project-files/T2273
cksync() {  # $1 = 팔 — 마디 ck 가 바뀌면 tgz 로 project-files 에
  local D=/dev/shm/t2273$1 last=""; while true; do
    local c=$(grep -o '"ck": [0-9]*' $D/run/progress.json 2>/dev/null | grep -o '[0-9]*$')
    if [ -n "$c" ] && [ "$c" != "$last" ] && [ -d $D/run/ck ]; then sleep 30; tar czf $P/$1/ck.tmp.tgz -C $D/run ck progress.json && mv $P/$1/ck.tmp.tgz $P/$1/ck.tgz && echo "$c" > $P/$1/ck.day; last=$c; fi
    [ -f $D/done ] && break; sleep 60; done; }
mkdir -p $P/a $P/b
cksync a & 
bash $H/run73.sh a &
A=$!
# 가름: Ⓐ ck = 400 이 서면
D=/dev/shm/t2273a; O=/dev/shm/t2273b
until [ "$(grep -o '"ck": [0-9]*' $D/run/progress.json 2>/dev/null | grep -o '[0-9]*$')" = "400" ]; do sleep 20; done
sleep 10; mkdir -p $O/run $O/obs; cp -a $D/run/ck $O/run/; cp $D/run/progress.json $O/run/; cp -a $D/obs/. $O/obs/
node -e '
const fs=require("fs"),f="/dev/shm/t2273b/run/progress.json",p=JSON.parse(fs.readFileSync(f));
p.dir="/dev/shm/t2273b/run"; p.ck=400; p.done=false; p.tries=0; p.segs=p.segs.filter(s=>s.to<=400);
for (const k in p.env) if (typeof p.env[k]==="string") p.env[k]=p.env[k].split("/dev/shm/t2273a").join("/dev/shm/t2273b");
p.env.T2273_SEED_FROM_STORE="1"; p.env.XENV=(p.env.XENV||"")+" T2273_SEED_FROM_STORE=1";
fs.writeFileSync(f,JSON.stringify(p,null,1)); console.log("Ⓑ 가름", p.ck, p.segs.length, Object.keys(p.env).filter(k=>/t2273/.test(p.env[k])).join(","));'
cksync b &
bash $H/run73.sh b
wait $A
