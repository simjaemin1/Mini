#!/usr/bin/env node
// @regress
// @bait 4
// === scripts/test-t2422-lot-edge.js — 빈터 가장자리에서 칸이 말하는 쪽은 집터가 다 드는 자리다 (T2422) ===
// ★왜 [지시 T2422 · 보고/T2419 6절] 여름 어촌12 손님이 터 값을 다 들고도 빈터 서쪽 가장자리에서 "막힌 칸 — 북서로 한두 걸음" ↔ "빈터가 바로 앞"을 23분 되풀이했다. 칸이 막힌 칸의 반대쪽만 보고 빈터 안인지는 안 봤다.
// 제품 글자 그대로(`70-lobby.js` · `dir-word.js` · 존 0 · 브라우저 0) — 물이 굽은 빈터 넷에서 칸 말만 글자대로 따르는 손:
//   ㉠ 가장자리 어디로 들어와도 몇 번 안에 집터 아홉 칸이 다 드는 자리에 선다(맴돎 0) · 칸이 가리킨 자리는 그 자체로 드는 자리
//   ㉡ 집터가 빈터 밖으로 나갈 때도 쪽 · 걸음을 말한다(종전 글은 "영토 밖으로" — 거꾸로)
//   ㉢ 남의 사유지 · 남의 건물 · 서버만 아는 막힌 칸은 피한다 · 내 건물 · 풀린 내 칸은 안 피한다 · 드는 자리가 없으면 없다고 말하고 단추를 걷는다
//   ㉣ 「마을 땅 밖으로 △으로 조금 걸어」 — 그 쪽이 물에 막히면 막히지 않고 땅 밖에 닿는 쪽 · 안 막히면 종전 쪽 그대로
//   ㉤ 빈터가 강에 갈려 손님이 건너편에 서면(또는 그쪽에서 오면) 돌아가는 길을 한 토막씩 말해 끝내 터 자리에 세운다(어촌12 60분 판)
// 미끼: ㉠ 빈터 안인지 안 봄 → ㉠ · ㉡ 서버가 막은 칸을 안 적음 → ㉢ · ㉢ 막힘을 안 보고 마을 반대쪽 → ㉣ · ㉣ 밖에서 돌아가는 길을 뺌 → ㉤ (자리마다 1곳)
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const DW = require(path.join(ROOT, 'public', 'dir-word.js')).dirWord, SRC = rd('public/client/70-lobby.js'), JO = /function vvJosa\([\s\S]*?\n}\n/.exec(rd('public/client/52-v-village-view.js'))[0];
const S = 32, OX = 3200, OY = 6400, F = Math.floor, mid = (t) => t * S + S / 2;   // 존 원점이 0 이 아닌 존 — 로컬 · 절대를 섞으면 바로 어긋난다
const ANG = {}; for (let k = 0; k < 64; k++) { const a = k * Math.PI / 32, w = DW(Math.cos(a), Math.sin(a)), o = ANG[w] = ANG[w] || { x: 0, y: 0 }; o.x += Math.cos(a); o.y += Math.sin(a); }
const angOf = (w) => Math.atan2(ANG[w].y, ANG[w].x);
const LC = [40, 40], LOT = { x: mid(LC[0]), y: mid(LC[1]), r: 320 };   // 빈터(존 로컬 px) — 서버 기본 반경 10칸
function client(src, wet) {   // 제품 칸 + 화면이 아는 것(물 · 사유지 · 건물 · 미리보기)
  const X = vm.createContext({ console, Math, JSON, Map, Set, WeakMap, Date, URLSearchParams, location: { search: '' }, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, window: {}, uiCfg: {}, primaryZoneId: 'z', CL_BUILDING_SIZE: S,
    myPlayerId: 'me', myUsername: 'me', sendPrimary() {}, myAbsPredicted: { x: 0, y: 0 }, lotPreview: null, isTerrainBlockedAtAbs: (x, y) => wet(F((x - OX) / S), F((y - OY) / S)), DW });
  X.conns = new Map([['z', { meta: { worldOffsetX: OX, worldOffsetY: OY }, claims: new Map(), buildings: new Map(), resources: new Map(), simVillages: [] }]]);
  vm.runInContext(JO, X); vm.runInContext(src, X); return X;
}
function rig(src, wet, o) {
  o = o || {}; const X = client(src, wet), c = X.conns.get('z'); (o.claims || []).forEach((q, i) => c.claims.set(i, q)); (o.blds || []).forEach((q, i) => c.buildings.set(i, q));
  const inn = (x, y) => Math.hypot(mid(x) - LOT.x, mid(y) - LOT.y) <= LOT.r;
  const why = (x, y) => wet(x, y) || (o.srv && o.srv(x, y)) || (o.claims || []).some((q) => !(q.ownerPid === 'me' && q.state === 'free') && x === F(q.x / S) && y === F(q.y / S)) || (o.blds || []).some((b) => b.ownerId !== 'me' && !b.floor && x === F(b.x / S) && y === F(b.y / S));
  const probe = (x, y) => { const cx = F(x / S), cy = F(y / S), cells = []; let out = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (why(cx + dx, cy + dy)) cells.push([dx, dy, 'w']); if (!inn(cx + dx, cy + dy)) out = true; } return { cx, cy, cells, gate: !cells.length && out ? '개인 사유지는 내 마을 땅 안에만' : null }; };   // 서버 `_t1392Check` 의 꼴
  const say = (p) => {   // 제품 칸 — { q: 서버 답, g: 글, btn }
    const q = probe(p.x, p.y); X.myAbsPredicted = { x: p.x + OX, y: p.y + OY }; X.lotPreview = { x0: q.cx * S + OX, y0: q.cy * S + OY, side: 3, cells: q.cells, gate: q.gate, key: '' };
    X.__q = q; X.__L = { x: LOT.x + OX, y: LOT.y + OY, r: LOT.r };
    const P = vm.runInContext(`(() => { const q = __q, c = conns.get('z'), me = myAbsPredicted, I = { state: { vid: 1, lotOk: true }, me, words: DW, anchor: () => ({ x: me.x - 1000, y: me.y }), join: { member: true }, firstJoin: { cost: { wood: 12, stone: 8 } }, inv: { wood: 16, stone: 9 }, bag: { wood: 16, stone: 9 },
      lotBad: { cells: q.cells.length, gate: q.gate, sx: q.cells.reduce((t, a) => t + a[0], 0), sy: q.cells.reduce((t, a) => t + a[1], 0) }, lotSpot: typeof onbLotSpot === 'function' ? (l) => onbLotSpot(c, l, DW) : null };
      const p = onbJoinPlan(I, I.state, __L, Math.hypot(me.x - __L.x, me.y - __L.y) <= __L.r, (k) => ({ k })), s = I.lotSpot ? I.lotSpot(__L) : null; return { p, s }; })()`, X);
    return { q, btn: P.p.btn || null, s: P.s && P.s.x ? { x: P.s.x - OX, y: P.s.y - OY, far: P.s.far } : P.s, g: P.p.guide.map((x) => x && x.k ? `[${x.k}]` : x).join('') };
  };
  //   글자대로만 걷는 손 — 말한 낱말 폭의 가운데로 n칸을 곧게(물 앞에 섬 · 옆으로 안 비킴) · 쪽이 없으면 빈터 가운데로 곧게. at = 멈춘 자리
  const line = (p, a, d) => { let q = p; for (let g = 0; g < d; g += 8) { const z = { x: q.x + Math.cos(a) * 8, y: q.y + Math.sin(a) * 8 }; if (wet(F(z.x / S), F(z.y / S))) break; q = z; if (!probe(q.x, q.y).cells.length && !probe(q.x, q.y).gate && d === Infinity) break; } return q; };
  const walk = (p, end) => {
    for (let n = 0; n < 40; n++) { const m = say(p), out = Math.hypot(p.x - LOT.x, p.y - LOT.y) > LOT.r; if (!out && !m.q.cells.length && !m.q.gate) { if (end) Object.assign(end, p); return n; }
      const e = /— (.+?)으로 (한두|\d+) ?걸음 옮기십시오/.exec(m.g); if (e && !ANG[e[1]]) return -1; if (!e && !out) return -1;
      p = e ? line(p, angOf(e[1]), (e[2] === '한두' ? 2 : +e[2]) * S) : line(p, Math.atan2(LOT.y - p.y, LOT.x - p.x), Infinity); }
    return -1;
  };
  const edges = (k) => { const a = k * Math.PI / 16, p = { x: LOT.x + Math.cos(a) * (LOT.r - 6), y: LOT.y + Math.sin(a) * (LOT.r - 6) }; return wet(F(p.x / S), F(p.y / S)) ? null : p; };
  return { X, say, walk, edges, probe };
}
const [A, B] = LC, WET = {   // 물 — 빈터를 가르는 네 꼴(칸 좌표 · 빈터 가운데 기준)
  '동쪽 물 · 서쪽 만': (x, y) => x - A > 5 || (x - A > -8 && x - A < -5 && Math.abs(y - B) < 3), '빗금 물가': (x, y) => (x - A) + (y - B) > 3, '좁은 띠': (x, y) => Math.abs(y - B) > 4, '가운데 못': (x, y) => Math.hypot(x - A, y - B) < 4 };
const ring = (src) => { const r = { n: 0, bad: 0, max: 0, spot: 0, far: 0 }; for (const k in WET) { const R = rig(src, WET[k]); for (let i = 0; i < 32; i++) { const p = R.edges(i); if (!p) continue; r.n++; const w = R.walk(p); if (w < 0) r.bad++; else r.max = Math.max(r.max, w); const m = R.say(p); if (m.s && m.s.far) r.far++; else if (m.s && m.s.x) { const q = R.probe(m.s.x, m.s.y); if (!q.cells.length && !q.gate) r.spot++; } } } return r; };

console.log('㉠ ㉡ 가장자리 → 드는 자리');
const r1 = ring(SRC);
ok(r1.n > 60 && r1.bad === 0 && r1.max <= 5, '★가장자리 어디서 들어와도 맴돌지 않고 집터가 드는 자리에 선다', JSON.stringify(r1));
ok(r1.spot + r1.far === r1.n && r1.far < r1.n / 10, '칸이 가리킨 자리에서 서버 답 = 막힌 칸 0 · 빈터 안(꺾어 가는 첫 토막은 빼고 셈)', `${r1.spot} + 꺾음 ${r1.far} / ${r1.n}`);
{ const m = rig(SRC, () => false).say({ x: LOT.x - LOT.r + 6, y: LOT.y }); ok(m.q.gate && /발밑 집터가 빈터 밖으로 나갑니다 — .+으로 \d+걸음 옮기십시오\./.test(m.g) && !/영토 밖으로/.test(m.g) && m.btn === 'claim', '집터가 빈터 밖으로 나가면 빈터 안쪽을 말한다', m.g.slice(0, 80)); }
{ const m = rig(SRC, () => false).say({ x: LOT.x, y: LOT.y }); ok(/^여기가 빈터입니다\. 터 잡기 단추를 누르거나 \[C\] 키로 선 자리에 터를 잡으십시오\. 나무 12개와 돌 8개가 듭니다\.$/.test(m.g), '드는 자리에 서 있으면 종전 글 그대로', m.g); }

console.log('㉢ 땅 말고 막는 것');
const hold = (src) => {   // 서쪽 다섯 칸만 마른 빈터 — 그 안을 하나씩 막는다
  const dry = (x, y) => !(Math.abs(x - A) <= 2 && Math.abs(y - B) <= 1), at = { x: mid(A - 2), y: LOT.y }, one = (o) => rig(src, dry, o).say(at), goes = (o) => { const e = {}; return rig(src, dry, o).walk(at, e) < 0 ? 'none' : F(e.x / S) - A; }, cl = (x, who, state) => ({ x: x * S, y: B * S, w: S, h: S, kind: 'personal', ownerPid: who, state: state || 'active' }), bl = (x, who) => ({ x: mid(x), y: mid(B), ownerId: who });
  const sees = (m) => (m.s && m.s.x ? F(m.s.x / S) - A : 'none');
  const R = rig(src, dry, { srv: (x, y) => x === A && y === B }); R.say(at); R.say({ x: mid(A + 1), y: LOT.y });
  return { free: sees(one({})), claim: goes({ claims: [cl(A - 1, 'you')] }), bld: goes({ blds: [bl(A - 1, 'you')] }), mine: sees(one({ blds: [bl(A - 1, 'me')] })), again: sees(one({ claims: [cl(A - 1, 'me', 'free')] })), srv: sees(R.say(at)), none: one({ claims: [cl(A, 'you')] }) };
};
const h = hold(SRC);
ok(h.free === -1 && h.claim === 1 && h.bld === 1, '남의 사유지 · 남의 건물이 선 칸을 피해 다음 자리를 말한다', JSON.stringify([h.free, h.claim, h.bld]));
ok(h.mine === -1 && h.again === -1, '내 건물 · 풀린 내 칸은 막지 않는다(서버와 같음)', JSON.stringify([h.mine, h.again]));
ok(h.srv === 'none', '★서버만 아는 막힌 칸은 한 번 듣고 나면 다시 안 부른다', String(h.srv));
ok(/아홉 칸이 다 비어 있는 자리가 없습니다/.test(h.none.g) && !h.none.btn && !/옮기십시오/.test(h.none.g), '드는 자리가 없으면 없다고 말하고 터 잡기 단추를 걷는다', h.none.g);

console.log('㉤ 강 건너편');   // 여름 어촌12 꼴 — 빈터 서쪽 끝이 강 건너 · 다리목은 빈터 밖 남쪽
const RIV = (x, y) => x - A >= -8 && x - A <= 0 && y - B < 14, far = (src) => { const R = rig(src, RIV), r = { n: 0, bad: 0, max: 0 }; for (let y = -6; y <= 6; y += 2) for (const x of [-9, -12, -16]) { r.n++; const w = R.walk({ x: mid(A + x), y: mid(B + y) }); if (w < 0) r.bad++; else r.max = Math.max(r.max, w); } return r; };
const f0 = far(SRC), fm = rig(SRC, RIV).say({ x: mid(A - 9), y: mid(B) }), fo = rig(SRC, RIV).say({ x: mid(A - 16), y: mid(B) });
ok(f0.bad === 0, '★강 건너 기슭 · 그 바깥 어디서든 말대로만 걸어 터 자리에 선다', JSON.stringify(f0));
ok(/^여기서는 빈터의 터 자리로 곧게 갈 수 없습니다 — .+으로 \d+걸음 옮기십시오\. 돌아가는 길은 모두 \d+걸음쯤입니다\.$/.test(fm.g) && !fm.btn && /곧게 갈 수 없습니다/.test(fo.g), '빈터 안 · 밖 같은 글 · 터 잡기 단추는 걷는다', fm.g);
{ const m = rig(SRC, RIV).say({ x: mid(A + 14), y: mid(B) }); ok(/화살표 쪽으로 가면 빈터입니다/.test(m.g), '곧게 갈 수 있는 밖에서는 종전 글 그대로', m.g); }
{ const isle = rig(SRC, (x, y) => RIV(x, y) || y - B >= 14).say({ x: mid(A - 16), y: mid(B) }); ok(/화살표 쪽으로 가면 빈터입니다/.test(isle.g), '땅으로 이어지지 않으면 종전 글(없는 길을 지어내지 않는다)', isle.g); }

console.log('㉣ 마을 땅 밖으로');
const out = (src, wet) => {   // 마을 땅 = 가운데 둘레 ±12칸 네모 · 선 자리 = 가운데에서 동쪽(세계) 6칸
  const X = client(src, wet), b = []; for (let y = -12; y <= 12; y++) b.push(-12, y, 8, 12, y, 2);
  const v = { id: 7, cx: 60, cy: 60, b, name: '갑' }; X.conns.get('z').simVillages = [v]; X.__L = { x: OX + 60.5 * S, y: OY + 60.5 * S, vid: 7 }; X.__me = { x: OX + 66.5 * S, y: OY + 60.5 * S };
  const g = vm.runInContext(`(() => { const c = conns.get('z'), I = { me: __me, words: DW, wordsNear: 10, landWalk: typeof onbLandWalk === 'function' ? (L) => onbLandWalk(c, L) : null }; return onbLookTxt(I, '덤불', false, __L); })()`, X), m = /땅 밖으로 (.+?)으로 조금 걸어/.exec(g);
  let end = '안 나감'; if (m) { const a = angOf(m[1]); for (let n = 1; n < 60; n++) { const x = F(66.5 + Math.cos(a) * n), y = F(60.5 + Math.sin(a) * n); if (wet(x, y)) { end = '막힘'; break; } if (Math.abs(x - 60) > 12 || Math.abs(y - 60) > 12) { end = '나감'; break; } } } return { w: m && m[1], end };
};
const dryO = out(SRC, () => false), wetO = out(SRC, (x) => x > 68);
ok(dryO.w === DW(1, 0) && dryO.end === '나감', '안 막히면 종전 쪽(마을 가운데의 반대쪽) 그대로', JSON.stringify(dryO));
ok(wetO.end === '나감' && wetO.w !== DW(1, 0), '★그 쪽이 물에 막히면 땅 밖에 닿는 딴 쪽', JSON.stringify(wetO));

console.log('미끼');
const b1 = LB.swap(SRC, 'Math.hypot(mid(x) - lot.x, mid(y) - lot.y) <= lot.r && !bad(x, y)', '!bad(x, y)'), q1 = ring(b1.src);
ok(b1.n === 1 && q1.bad > 0 && q1.spot < q1.n, '★미끼 ㉠ 빈터 안인지 안 봄 → 맴돎', `바꾼 자리 ${b1.n} · ${JSON.stringify(q1)}`);
const b2 = LB.swap(SRC, 'for (const q of LP.cells) if (!mine(', 'for (const q of []) if (!mine('), q2 = hold(b2.src);
ok(b2.n === 1 && q2.srv !== 'none' && q2.free === -1, '★미끼 ㉡ 서버가 막은 칸을 안 적음 → 같은 자리로 또 부른다', `바꾼 자리 ${b2.n} · ${q2.srv}`);
const b3 = LB.swap(SRC, 'if (go(w0) < Infinity) return w0;', 'return w0;'), q3 = out(b3.src, (x) => x > 68);
ok(b3.n === 1 && q3.end === '막힘', '★미끼 ㉢ 막힘을 안 봄 → 물 쪽을 가리킨다', `바꾼 자리 ${b3.n} · ${JSON.stringify(q3)}`);
const b4 = LB.swap(SRC, 'if (so && so.far) return round(so);', ''), q4 = far(b4.src);
ok(b4.n === 1 && q4.bad > 0, '★미끼 ㉣ 빈터 밖에서 돌아가는 길을 안 말함 → 강가에서 맴돎', `바꾼 자리 ${b4.n} · ${JSON.stringify(q4)}`);
console.log(`\n통과 ${pass} · 실패 ${fail}`);
process.exit(fail ? 1 : 0);
