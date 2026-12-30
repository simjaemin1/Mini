#!/usr/bin/env node
// [T2467] 가을 광산4 손님이 선 그 칸(T2462 판 · 존 (41342, 42922))의 둘레 건물(±10칸)과 물을 그대로 놓고 「모닥불 피우기」 칸에 다시 물음 — node spot.js <near.json> 이름=<70-lobby.js> …
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..', '..', 'scripts'), T = fs.readFileSync(R + '/test-t2435-hut-trip.js', 'utf8'), M = { exports: {} };
new Function('require', '__dirname', 'module', T.slice(0, T.indexOf('const A = say(LSRC);')).replace(/^#!.*/, '') + '\nmodule.exports = { client, OX, OY };')((p) => (p.startsWith('./') ? require(path.join(R, p)) : require(p)), R, M);
const { client, OX, OY } = M.exports, N = JSON.parse(fs.readFileSync(process.argv[2])), WD = require('../../public/dir-word.js').dirWord, GX = 1291, GY = 1341;
for (const a of process.argv.slice(3)) {
  const [n, f] = a.split('='), C = client(fs.readFileSync(f, 'utf8')), B = new Map(); N.L.forEach((b, i) => { if (b[0] !== 'size') B.set(i, { id: i, type: b[0], x: GX * 32 + 16 + b[1] * 32, y: GY * 32 + 16 + b[2] * 32, floor: b[3] }); });
  C.run('var myPlayerId = "me"; this.__set = (w, b) => { isTerrainBlockedAtAbs = w; conns.get("z").buildings = b; };'); C.run('__set')((x, y) => { const r = N.g[Math.floor((y - OY) / 32) - GY + 12], q = r && r[Math.floor((x - OX) / 32) - GX + 20]; return q === 'w' || q === '#'; }, B);
  let me = { x: OX + 41342, y: OY + 42922 };
  for (let i = 0; i < 40; i++) {
    C.plan({ me, bag: { wood: 5 }, tools: [], rest: 5, stage: null }, { bldRecipes: { item_campfire: { _buildType: 'campfire', wood: 3 } }, words: WD }); C.run("__I.fireSpot = (p) => onbFireSpot(conns.get('z'), p)");
    const t = C.run('onbFirePlan(__I, (k) => `[${k}]`).guide.join("")'), s = C.run('__I.fireSpot(__I.me)'); if (!i || !s) console.log(n, `${i}번째 걸음 · 처음 자리에서 (${Math.floor((me.x - OX) / 32) - GX}, ${Math.floor((me.y - OY) / 32) - GY})칸 |`, t.slice(0, 170)); if (!s) break;
    const g = s.leg || s.out || s; if (g.x == null) break; const d = Math.hypot(g.x - me.x, g.y - me.y), k = Math.min(1, 32 / d); me = { x: me.x + (g.x - me.x) * k, y: me.y + (g.y - me.y) * k };
  }
}
