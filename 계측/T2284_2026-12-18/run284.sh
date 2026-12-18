#!/bin/bash
# run284.sh <이름> <끝 날> <추가 env JSON> — T2272 runlive.sh 그대로(live-d100b 날 100 · 로컬 꼴 · 몸 무제한 · 관찰기 obs65 · obs83 · obs216 · obs256 · who272 · obs-hook) · 틀(stump272) 뺌 · 마디 5날(상자가 죽어도 5날만 잃음)
w=$1; E=$2; X=$3; R=/home/user/t2284run; D=$R/$w; T=/home/user/t2284w; L=/home/user/t2284
cd $T
if [ ! -f $D/progress.json ]; then mkdir -p $D; tar -C $D -xzf /mnt/project-files/worlds/T1879/live-d100b.tgz
  node -e '
const fs=require("fs"),D=process.argv[1],p=D+"/progress.json",o=JSON.parse(fs.readFileSync(p));const L="/home/user/t2284/",w=require("path").basename(D);
o.dir=D;o.done=false;o.days=+process.argv[3];o.cuts=[];for(let c=105;c<o.days;c+=5)o.cuts.push(c);o.tries=0;
o.env=Object.assign({T577_BODY:"1",T2272_ROOT:"/home/user/t2284w",LIVE_OUT:L+w+".live.jsonl",T2147_OBS:L+w+".obs",T2256_OUT:L+w+".o256.jsonl",T2216_OUT:L+w+".obs216.jsonl",T2272_WHO:L+w+".who.jsonl",T2272_WHO_V:"광산6,광산1,광산4,광산2,어촌1,어촌16,어촌8",
 NODE_OPTIONS:"--require /tmp/t2165/obs65.cjs --require /tmp/t2183/obs83.cjs --require /tmp/t2216/obs216.cjs --require /tmp/t2256/obs256.cjs --require "+L+"who272.cjs --require "+L+"obs-hook.cjs"},JSON.parse(process.argv[2]||"{}"));fs.writeFileSync(p,JSON.stringify(o,null,1));' $D "$X" $E
fi
mkdir -p $R/tmp-$w; TMPDIR=$R/tmp-$w setsid node scripts/t1308-long-run.js --resume $D >> $L/$w.runner.log 2>&1 &
echo "띄움 pid $! $(TZ=Asia/Seoul date +%H:%M) $X" >> $L/$w.runner.log
