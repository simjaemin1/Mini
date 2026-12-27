#!/bin/bash
# 온 마을 표를 세 몫으로 나눠 나란히: run-allvein.sh <세계 db> <날> <낼 json>   (손잡이는 환경 그대로)
D=$(cd "$(dirname "$0")" && pwd); T=$(mktemp -d)
for i in 0 1 2; do (sleep $i; node --experimental-sqlite --no-warnings "$D/allvein.js" "$1" "$2" "$T/$i.json" $i/3) & done; wait
node -e 'const fs=require("fs"),[T,O]=process.argv.slice(1);fs.writeFileSync(O,JSON.stringify([0,1,2].flatMap(i=>JSON.parse(fs.readFileSync(T+"/"+i+".json")))))' "$T" "$3"; rm -rf "$T"
