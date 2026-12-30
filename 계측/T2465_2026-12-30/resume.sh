#!/bin/bash
# T2465 — 앞 판이 끝난 세계에서 그 손님을 이어 걷는다(집터가 문 앞이 막힌 자리인 T2462 가을 광산4 손님). 판틀은 T2462 guest97 그대로, 존 · 중앙 db 와 손님 표만 앞 판 것.
# 쓰는 법: G=광산4 CAP=15 bash resume.sh <이름> <앞 판 after.db> <앞 판 central.db> <손님 이름 t2173dN> <날>   · 배 · 목은 90 에서 시작(먹고 마시는 걸음이 안 끼게)
#   T65_TRIP='{"vid":…,"item":"stone","n":1,"name":"어촌10","back":true}' = 이웃 마을에서 돌아오던 손님(화면이 쥔 기억이라 새로 들어가면 사라진다)
set -eu
D=$(cd "$(dirname "$0")" && pwd); R=$D/../T2462_2026-12-30; export T65_NAME=$4 T65_CDB=/tmp/t65-c-$1.db T65_TOK
cp "$3" "$T65_CDB"
T65_TOK=$(cd "$D/../.." && node -e "const D=require('better-sqlite3');const d=new D(process.argv[1]);d.prepare('update players set hunger=90, thirst=90 where name=?').run(process.argv[2]);console.log(d.prepare('select guest_token t from players where name=?').get(process.argv[2]).t);d.pragma('wal_checkpoint(TRUNCATE)');d.close()" "$T65_CDB" "$4")
node -e "
const fs=require('fs');let s=fs.readFileSync('$R/guest97.js','utf8');const rep=(a,b)=>{if(s.split(a).length!==2)throw new Error('자리 '+a);s=s.replace(a,()=>b);};
rep(\"if (BASE !== 'none') fs.copyFileSync(BASE, ZDB);\",\"if (BASE !== 'none') fs.copyFileSync(BASE, ZDB); fs.copyFileSync(process.env.T65_CDB, CDB);\");
rep('  await pg.goto(','  await pg.addInitScript((t) => { try { localStorage.setItem(\"durango_guest_token\", t); } catch (e) {} }, process.env.T65_TOK);\n  await pg.goto(');
rep('\`t2173\${PH[0]}\${gi}\`','process.env.T65_NAME');   // 이름이 다른 손님 것이면 문이 거절한다
if(process.env.T65_TRIP)rep(\"if (!w.ok) { R.err = '입장 실패'; return R; }\",\"if (!w.ok) { R.err = '입장 실패'; return R; } await pg.evaluate((T) => { let n = 0; const h = setInterval(() => { if (!onbTrip) onbTrip = Object.assign({ t: Date.now() }, T); if (++n > 20) clearInterval(h); }, 500); }, JSON.parse(process.env.T65_TRIP));\");
fs.writeFileSync('$R/guest97r.js',s)"
RIGJS=guest97r.js bash "$R/run.sh" "$1" "$2" "$5"
rm -f "$R/guest97r.js" "$T65_CDB"
