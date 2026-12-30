#!/usr/bin/env node
// [T2467] 온 마을 셈 — 집터가 있는 손님이 물가에서 물고기 둘을 낚고 배가 고픈 채(허기 44) 불을 놓아 구워 먹을 때까지, 짐 덜기가 도중에 집터로 되돌리나. 칸은 그려진 그대로(onbNextPlan → onbPayPack).
//   자리 = 마을 빈터에서 40 · 90 · 150 걸음 고리의 여섯 쪽마다 가장 가까운 민물가(그 고리에서 서른 걸음 안) · 딴 짐 셋(8 · 16 · 24 kg) · 나무 자리와 물은 지도 · 나무 한 그루 5 ~ 8개(T2462 세 판에서 가장 잦은 넷) · 가까운 화덕은 없다고 봄
//   node sim67.js <지도.json> <철> 이름=<70-lobby.js> …
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '..', '..'), H = path.join(ROOT, 'scripts', 'test-t2436-shore-fire.js'), T = fs.readFileSync(H, 'utf8'), M = { exports: {} };
new Function('require', '__dirname', 'module', T.slice(0, T.indexOf('  const say = (p) =>')).replace(/^#!.*/, '') + '\n return { Cx, base, raw, W0, CELL }; }\nmodule.exports = { clientRun };')((p) => (p.startsWith('./') ? require(path.join(path.dirname(H), p)) : require(p)), path.dirname(H), M);
const KG = require(ROOT + '/server/weights.js').kgOfOrDefault, CV = require(ROOT + '/server/carry.js').MOVE_CURVE, CAP = 25, S = 32;
const mul = (kg) => { const r = kg / CAP; if (r <= CV[0][0]) return CV[0][1]; for (let i = 1; i < CV.length; i++) if (r <= CV[i][0]) return CV[i - 1][1] + (CV[i][1] - CV[i - 1][1]) * (r - CV[i - 1][0]) / (CV[i][0] - CV[i - 1][0]); return CV[CV.length - 1][1]; };
const [mf, season, ...src] = process.argv.slice(2), mp = JSON.parse(fs.readFileSync(mf)), SRC = src.map((a) => a.split('=')).map(([n, f]) => [n, M.exports.clientRun(fs.readFileSync(f, 'utf8'))]), W = {}; for (const k of ['wood', 'crucian', 'grilled_crucian', 'stone', 'fiber', 'twig']) W[k] = KG(k);
const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / S, L = Object.fromEntries(SRC.map(([n]) => [n, { n: 0, back: 0, steps: 0, sec: [], end: {} }]));
function guest(C, v, me, rest, wall) {
  const run = (q) => vm.runInContext(q, C.Cx), lot = v.lot, sea = me, bag = { crucian: 2, wood: 2 }; let hunger = 44, sec = 0, back = 0, steps = 0, fire = null, was = '', held = 'r1';
  run("(typeof onbShoreGo !== 'undefined') && (onbShoreGo = null); onbFishGo = false");
  const clear = (a, b) => { const d = D(a, b); for (let s = 1; s < d - 1; s++) if (wall(a.x + (b.x - a.x) * s / d, a.y + (b.y - a.y) * s / d)) return false; return true; }, trees = v.res.filter((r) => r[0] === 'tree').map((r) => ({ x: r[1], y: r[2], res: 'tree', type: 'tree' })), cut = new Set();
  const walk = (to) => { const kg = rest + Object.keys(bag).reduce((a, k) => a + bag[k] * (W[k] || 0), 0), d = D(me, to); sec += d / (2 * mul(kg)); hunger -= d / (2 * mul(kg)) * 0.035; me = { x: to.x, y: to.y }; };
  for (let i = 0; i < 40; i++) {
    const kg = rest + Object.keys(bag).reduce((a, k) => a + bag[k] * (W[k] || 0), 0), st = hunger < 8 ? 3 : hunger < 25 ? 2 : hunger < 50 ? 1 : 0, on = D(me, lot) < 1.5;
    const near = () => { let b = null; for (const t of trees) { if (cut.has(t)) continue; const d = D(t, me); if (d < 60 && (!b || d < b.d) && clear(me, t)) b = Object.assign({ d, t }, t); } return b; };
    const I = C.base({ at: me, H: hunger, st, home: true, winterOff: season !== '여름', axe: true, bag: Object.assign({}, bag), greet: { vid: 1, lines: ['', '지금은 급한 일이 없네.'], quest: null }, state: { vid: 1, shelter: { vid: 1, x: lot.x, y: lot.y } }, carry: { kg, cap: CAP, mv: mul(kg) }, weights: W, lotFloor: { half: 2.5 }, packLot: { x: lot.x, y: lot.y, on },
      fishWater: () => ({ adj: D(me, sea) < 1, x: sea.x, y: sea.y }), nearRes: (k) => (k && k.indexOf('tree') >= 0 ? near() : null), myFire: fire, held, cookHere: !!fire && D(me, fire) <= 2 });
    I.reach = (k) => (k === 'cook' ? { ok: false, x: me.x, y: me.y } : k === 'food' ? { ok: false } : null); C.Cx.__I = I;
    run('__p = onbNextPlan(__I); __q = onbPayPack(__I, __p)'); const q = run('__q'), base = run('__p && __p.selfFood') || (run('__p && __p.body') ? 'body' : '');
    if (!q) return { why: '칸 없음', sec, back, steps };
    if (q.payPack) { if (on) { const o = q.dropLot; if (!o || !(o.n > 0)) return { why: '놓기 헛말', sec, back, steps }; bag[o.item] -= o.n; continue; } if (base && st >= 1) { back++; steps += D(me, lot); } walk(lot); continue; }
    if (/손에 들기$/.test(q.item)) { const h = /낚싯대/.test(q.item) ? 'r1' : 'a1'; if (h === held) return { why: '들기 헛말', sec, back, steps }; held = h; sec += 3; continue; }
    if (q.put || (q.item === '모닥불 피우기' && !q.target)) { bag.wood -= 3; fire = { x: me.x, y: me.y, lit: true, hrs: 3 }; continue; }
    if (/굽기$/.test(q.item)) { if (q.target && D(me, q.target) > 2) { walk(q.target); continue; } sec += 20; return { why: '구움', sec, back, steps }; }
    if (/나무/.test(q.item) && q.target) { const t = near(); walk(q.target); if (t) cut.add(t.t); bag.wood += 5 + Math.abs(Math.round(q.target.x / 7) + Math.round(q.target.y / 5)) % 4; sec += 6; continue; }
    if (q.target) { if (q.item === was) return { why: '제자리 ' + q.item, sec, back, steps }; was = q.item; walk(q.target); continue; }
    if (/물고기 낚기/.test(q.item)) { bag.crucian++; sec += 9; continue; }
    return { why: q.item, sec, back, steps };
  }
  return { why: '못 끝냄', sec, back, steps };
}
for (const v of mp.out) {
  const wet = (x, y) => { const r = v.rows[Math.floor(y / S) - v.cy + v.R], q = r && r[Math.floor(x / S) - v.cx + v.R]; return q === 'w'; }, wall = (x, y) => { const r = v.rows[Math.floor(y / S) - v.cy + v.R], q = r ? r[Math.floor(x / S) - v.cx + v.R] || '#' : '#'; return q === '#' || q === 'w'; };
  for (const r of [40, 90, 150]) for (let k = 0; k < 6; k++) {
    const a = k * Math.PI / 3 + r, cx = v.lot.x + Math.cos(a) * r * S, cy = v.lot.y + Math.sin(a) * r * S; let s = null;
    for (let u = -30; u <= 30; u++) for (let w = -30; w <= 30; w++) { const x = (Math.floor(cx / S) + u) * S + 16, y = (Math.floor(cy / S) + w) * S + 16; if (wall(x, y) || !(wet(x + S, y) || wet(x - S, y) || wet(x, y + S) || wet(x, y - S))) continue; const d = Math.hypot(u, w); if (!s || d < s.d) s = { x, y, d }; }
    if (!s) continue;
    for (const rest of [8, 16, 24]) for (const [n, C] of SRC) { const o = guest(C, v, s, rest, wall), Q = L[n]; Q.n++; Q.end[o.why] = (Q.end[o.why] || 0) + 1; if (o.back) { Q.back++; Q.steps += o.steps; } Q.sec.push(o.sec); }
  }
}
for (const n of Object.keys(L)) { const Q = L[n], t = Q.sec.slice().sort((a, b) => a - b); console.log(JSON.stringify({ 철: season, 이름: n, 손님: Q.n, 배고픈채되돌림: Q.back, 되돌아간걸음평균: Q.back ? Math.round(Q.steps / Q.back) : 0, 구울때까지분평균: +(Q.sec.reduce((a, b) => a + b, 0) / Q.n / 60).toFixed(2), 가운데: +(t[t.length >> 1] / 60).toFixed(2), 끝: Q.end })); }
