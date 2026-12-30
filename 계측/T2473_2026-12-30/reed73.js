#!/usr/bin/env node
// [T2473 ③] 가을 임업1(T2469 판 43.0분 = 2580초) 손님이 풀 넷을 벤 그 순간을 칸에 다시 묻는다 — node reed73.js 이름=<70-lobby.js> …
//   그 순간(판 원본 run-autcap/run.json): 짐 60.2 kg · 허기 52(초당 0.0347) · 서까래 6 · 풀 4 · 나무 1 · 돌 5 · 집터 240걸음 · 서버 답 "여기가 갈대 물가" · 덤불 철 밖
//   덧: 한 번 더 베어 풀 열둘이 될 때까지(갈대 한 자리 = 넷 · 마르면 여덟 걸음 옆 자리로 답) 칸 이름을 잇는다.
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..', '..', 'scripts'), T = fs.readFileSync(R + '/test-t2435-hut-trip.js', 'utf8'), M = { exports: {} };
new Function('require', '__dirname', 'module', T.slice(0, T.indexOf('const A = say(LSRC);')).replace(/^#!.*/, '') + '\nmodule.exports = { client, G0, P, S32, OX, OY, bagKg };')((p) => (p.startsWith('./') ? require(path.join(R, p)) : require(p)), R, M);
const { client, G0, P, S32, OX, OY, bagKg } = M.exports;
for (const a of process.argv.slice(2)) {
  const [n, f] = a.split('='), src = fs.readFileSync(f, 'utf8');
  for (const [say, tools, hu] of [['그 순간', ['axe', 'pickaxe'], 52], ['먹고 난 뒤', ['axe', 'pickaxe'], 99], ['허기 35', ['axe', 'pickaxe'], 35]]) {
    const C = client(src), me = P(0, -240), bag = { wood: 1, stone: 5, fiber: 4, rafter: 6, twig: 6, pebble: 1 }, G = G0({ me, bag, tools, held: 'axe', stage: 2, hunger: hu, drain: 0.0347, rest: 60.2 - bagKg(bag) }), out = [];
    let at = { x: me.x, y: me.y }, cut = 2, i = 0;
    for (; i < 40; i++) {
      const here = Math.hypot(at.x - G.me.x, at.y - G.me.y) < 1, A = { ok: true, here, x: G.me.x - OX, y: G.me.y - OY, ex: at.x - OX, ey: at.y - OY, dir: '동쪽', steps: Math.round(Math.hypot(at.x - G.me.x, at.y - G.me.y) / S32) };
      C.clear(); const q = C.plan(G, { winterOff: true, reach: (k) => (k === 'reed' ? A : null), reedWas: () => A }); if (out[out.length - 1] !== q.item) out.push(q.item + `(풀 ${G.bag.fiber || 0})`);
      if (!i) console.log(n, say, '|', q.item, '|', q.t.slice(0, 160));
      if (!/재료 모으기|풀 모으기/.test(q.item)) { if (/만들기/.test(q.item)) { G.bag.fiber -= 12; G.bag.thatch = 3; continue; } break; }
      if (here) { G.bag.fiber++; if (++cut >= 4) { cut = 0; at = { x: at.x + 8 * S32, y: at.y }; } } else G.me = { x: at.x, y: at.y };
    }
    console.log('   차례', [...new Set(out.map((z) => z.replace(/\(.*/, '')))].join(' → '), '| 끝 가방', JSON.stringify(G.bag));
  }
}
