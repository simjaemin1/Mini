#!/usr/bin/env node
// [T2445] 칸대로만 곧게 걷는 손님(막히면 옆으로 비켜 봄) — 온 마을 빈터 앞에서 「사유지 터 잡기」 ↔ 「터에 쓸 ○○ 모으기」가 오간 번. 칸 글은 제품 글자(vm) · 땅 · 나무 · 바위는 map-hook.js 지도 · 화면에 온 자연물 = 두 덩이 안.
//   node sim45.js [-v] [--only 어촌1] <70-lobby.js> <지도.json> …   한 마을 = 출발 여섯(마을 한복판 · 빈터 둘레 15걸음 네 쪽 · 60걸음 하나) × 가방 둘(빈손 · 나무 1 돌 5)
'use strict';
const fs = require('fs'), path = require('path'), H = path.join(__dirname, '..', '..', 'scripts', 'test-t2432-lot-first.js'), T = fs.readFileSync(H, 'utf8'), M = { exports: {} };
new Function('require', '__dirname', 'module', T.slice(0, T.indexOf('const P = (dx, dy)')).replace(/^#!.*/, '') + '\nmodule.exports = { client, mulOf, OX, OY, W, COST, DW };')((p) => (p.startsWith('./') ? require(path.join(path.dirname(H), p)) : require(p)), path.dirname(H), M);
const { client, mulOf, OX, OY, W, COST, DW } = M.exports, WE = path.join(__dirname, '..', '..', 'public', 'water-e.js'), S = 32, av = process.argv.slice(2), vb = av[0] === '-v' && av.shift(), only = av[0] === '--only' ? av.splice(0, 2)[1] : null, SRC = fs.readFileSync(av.shift(), 'utf8');
const dirAng = new Map(); for (let k = 0; k < 64; k++) { const a = k * Math.PI / 32, w = DW(Math.cos(a), Math.sin(a)), o = dirAng.get(w) || { x: 0, y: 0 }; o.x += Math.cos(a); o.y += Math.sin(a); dirAng.set(w, o); }
function village(mp, v) {
  const C = client(SRC), X = C.X, g = (x, y) => { const r = v.rows[Math.floor((y - OY) / S) - v.cy + v.R]; return r ? r[Math.floor((x - OX) / S) - v.cx + v.R] || '#' : '#'; }, wall = (x, y) => { const q = g(x, y); return q === '#' || q === 'w'; };
  X.__wall = wall; X.__wet = (x, y) => { const q = g(x, y); return q === 'w' || q === 'b'; }; C.run(fs.readFileSync(WE, 'utf8')); C.c.simVillages = mp.vil; X.uiCfg.firstLot = { door: 2 };
  const all = v.res.map((r, i) => ({ id: 'r' + i, type: r[0], x: r[1], y: r[2], r: r[3], hp: 10 })), CH = mp.CH, A = Math.ceil(mp.act / CH), L = { x: v.lot.x + OX, y: v.lot.y + OY }, abs = (cx, cy) => ({ x: OX + cx * S + 16, y: OY + cy * S + 16 }), out = [];
  const near = (p, k) => all.filter((r) => r.type === k).map((r) => ({ x: r.x + OX, y: r.y + OY })).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
  const open = (p) => { for (let r = 0; r < 12; r++) for (let a = 0; a < 16; a++) { const q = { x: p.x + Math.cos(a * Math.PI / 8) * r * S, y: p.y + Math.sin(a * Math.PI / 8) * r * S }; if (!wall(q.x, q.y)) return q; } return null; };
  const home = abs(v.home[0], v.home[1]), starts = [home].concat([0, 1, 2, 3].map((k) => ({ x: L.x + Math.cos(k * Math.PI / 2 + 0.6) * 15 * S, y: L.y + Math.sin(k * Math.PI / 2 + 0.6) * 15 * S })), [{ x: L.x + 42 * S, y: L.y + 42 * S }]);
  for (const s0 of starts) for (const bag0 of [{}, { wood: 1, stone: 5 }]) {
    const me = open(s0); if (!me) continue; const dead = new Set(), bag = Object.assign({}, bag0); let held = null, ck = '';
    C.run('onbLotSeen = null; onbCellMemo = null; if (typeof onbLotKeep !== "undefined") onbLotKeep = null;');
    const sync = (p) => { const x = Math.floor((p.x - OX) / CH), y = Math.floor((p.y - OY) / CH), k = x + ',' + y + ',' + dead.size; if (k === ck) return; ck = k; C.c.resources.clear(); for (const r of all) if (!dead.has(r.id) && Math.abs(Math.floor(r.x / CH) - x) <= A && Math.abs(Math.floor(r.y / CH) - y) <= A) C.c.resources.set(r.id, r); };
    const inp = (p) => { sync(p); const I = C.input(p, Object.assign({}, bag), 3, { held, state: { vid: v.id, lotOk: true, lot: v.lot }, join: { member: { vid: v.id } } }); return C.run(`(() => { __o.lotSpot = (l) => onbLotSpot(conns.get('z'), l, __o.words); __o.landWalk = (l) => onbLandWalk(conns.get('z'), l); if (typeof onbLotKeep !== 'undefined') __o.lotKeep = () => onbLotKeep || (onbLotKeep = {}); return __o; })()`); };
    for (const p of [L, home, near(home, 'rock'), near(home, 'tree')]) if (p) C.note(inp(p));   // 지나온 자리 — 들어온 빈터 · 마을 · 첫 부탁의 바위와 나무
    let last = null, turns = 0, steps = 0, sec = 0, why = '끝남', log = [];
    for (let n = 0; n < 700; n++) {
      if (n % 8 === 0) C.note(inp(me)); const I = inp(me), q = C.plan(I); if (!q) { why = '칸 없음'; break; }
      const kind = /^사유지 터 잡기/.test(q.item) ? 'lot' : q.cItem || /모으기|들기/.test(q.item) ? 'get' : q.item; if (kind !== last) { if (last) { turns++; log.push(`${n}:${kind === 'lot' ? '터' : '모'}(${Math.round((me.x - L.x) / S)},${Math.round((me.y - L.y) / S)})`); } last = kind; }
      if (/손에 들기/.test(q.item)) { held = /도끼/.test(q.item) ? 'a' : 'p'; continue; }
      const inLot = Math.hypot(me.x - L.x, me.y - L.y) <= v.lot.r, full = (bag.wood | 0) >= COST.wood && (bag.stone | 0) >= COST.stone;
      if (full) { if (!inLot) steps += Math.hypot(me.x - L.x, me.y - L.y) / S; why = '다 모음'; break; }
      let b = null, d = 1; const mv = /— (.+?)으로 (?:돌아 )?(\d+)걸음 옮기십시오/.exec(q.t);
      if (q.at) { const D = Math.hypot(q.at.x - me.x, q.at.y - me.y); if (kind === 'get' && D < 1.6 * S) { const k = q.cItem === 'stone' ? 'rock' : 'tree', r = all.find((z) => !dead.has(z.id) && z.type === k && Math.hypot(z.x + OX - q.at.x, z.y + OY - q.at.y) < 2); if (!r) { why = '헛것'; break; } if (k === 'tree') { bag.wood = (bag.wood | 0) + 6; dead.add(r.id); } else bag.stone = (bag.stone | 0) + 6; continue; } b = Math.atan2(q.at.y - me.y, q.at.x - me.x); }
      else if (mv && dirAng.get(mv[1])) { const o = dirAng.get(mv[1]); b = Math.atan2(o.y, o.x); d = Math.min(3, +mv[2]); }
      if (b == null) { why = '쪽 없음'; break; }
      let ok = false; for (const da of [0, 0.5, -0.5, 1, -1]) { const x = me.x + Math.cos(b + da) * S, y = me.y + Math.sin(b + da) * S; if (!wall(x, y)) { me.x = x; me.y = y; ok = true; break; } }
      if (!ok) { why = '막힘'; break; } steps++; sec += 1 / mulOf(3 + (bag.wood | 0) * W.wood + (bag.stone | 0) * W.stone); if (n === 699) why = '못 끝냄';
    }
    out.push({ turns, steps: Math.round(steps), sec: Math.round(sec), why, log });
  }
  return out;
}
console.log('| 세계 | 마을 | 오감 > 5번 마을(걸음 > 5 손님) | 가장 많이 오간 번 | 걸은 손님 | 다 모음 | 못 끝냄 | 막힘 | 쪽 없음 | 다 모은 손님 걷는 초 가운데 |\n|' + ' --- |'.repeat(10));
for (const f of av) { const mp = JSON.parse(fs.readFileSync(f)); const R = [], bad = []; for (const v of mp.out) { if (only && v.name !== only) continue; const o = village(mp, v), m = Math.max(...o.map((q) => q.turns)); R.push(...o); if (m > 5) bad.push([v.name, m, o.filter((q) => q.turns > 5).length]); if (vb) o.forEach((q, i) => (only || q.turns > 5) && console.log('  ', v.name, i, q.turns, q.steps, q.why, q.log.slice(0, 8).join(' '))); }
  if (process.env.JSON_OUT) fs.appendFileSync(process.env.JSON_OUT, JSON.stringify([path.basename(f, '.json'), R.map((q) => [q.why, q.sec, q.turns])]) + '\n');
  const c = (w) => R.filter((q) => q.why === w).length, s = R.filter((q) => q.why === '다 모음').map((q) => q.sec).sort((a, b) => a - b); console.log(`| ${path.basename(f, '.json')} | ${mp.out.length} | ${bad.length}(${bad.reduce((a, q) => a + q[2], 0)}) ${bad.sort((a, b) => b[1] - a[1]).map((q) => q[0]).join(' ')} | ${Math.max(...R.map((q) => q.turns))} | ${R.length} | ${c('다 모음')} | ${c('못 끝냄')} | ${c('막힘')} | ${c('쪽 없음')} | ${s[s.length >> 1]} |`); }
