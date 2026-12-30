#!/usr/bin/env node
// [T2472] first.js 산출 → 철마다 표 — node tab.js <out 폴더> [-v]
//   한 철 = 이어진 세계 셋(들어온 순간 · 첫 마감 뒤 · 둘째 마감 뒤). 마감은 손님 판과 같게 들어온 지 14분 · 38분. 권하는 부탁이 없으면 다음 마감을 기다린다.
//   광석을 권받았는데 마감까지 곡괭이를 못 만들었으면 새 판을 다시 듣는다(T2454).
'use strict';
const fs = require('fs'), path = require('path'), D = process.argv[2], VB = process.argv.includes('-v'), MD = (a) => a.length ? a.slice().sort((x, y) => x - y)[a.length >> 1] : NaN;
const SEA = { '봄 첫날': ['spring_0', 'spring_1', 'spring_2'], '봄 45일': ['spring_45', 'spring_46', 'spring_47'], '여름': ['summer_0', 'summer_1', 'summer_2'], '가을': ['autumn_0', 'autumn_1', 'autumn_2'], '겨울': ['winter_0', 'winter_1', 'winter_2'] };
const CLOSE = [14 * 60, 38 * 60, 62 * 60], isOre = (k) => /^ore(_|$)|_ore$/.test(k || ''), KO = { wood: '나무', stone: '돌', fish: '물고기', herb: '약초', hide: '가죽', meat: '고기', salt: '소금', ore_gold: '금 광석', ore_silver: '은 광석', ore_copper: '구리 광석', ore_lead: '납 광석', ore_tin: '주석 광석', ore_obsidian: '흑요석', ore_sulfur: '유황' }, ko = (k) => KO[k] || k;
const SP = { walk: 1, act: 1 }, T = (z) => z.walk * SP.walk + z.act * SP.act, R = (o) => o;
const C = {   // 고르는 길 → { s, kind, name } | { bad: 까닭 }
  now(O) { const p = O.pick; if (!p) return { bad: O.err ? '칸 오류' : '권하는 부탁 없음' }; const ex = p.vvOpen ? 4 : 0;
    if (p.kind === 'own') { const q = O.own.find((r) => r.item === p.q) || O.own.find((r) => (r.give || []).includes(p.q)) || O.own.find((r, i) => (O.rows[i].give || []).includes(p.q)); return q && q.ok ? { s: T(q) + ex, kind: isOre(q.item) ? 'ore' : 'own', name: `${ko(q.item)} ${q.n}`, z: q } : { bad: `${ko(p.q)}: ${q ? q.why : '줄 없음'}` }; }
    if (p.kind === 'trip') { const q = O.trip.find((r) => r.vid === p.q.vid && r.item === p.q.item); if (!q) return { bad: '이웃 줄 없음' }; return q.full.ok ? { s: T(q.full) + ex, kind: 'trip', name: `${q.name} ${ko(q.item)} ${q.n}`, z: q.full, live: q.live, q } : { bad: `${q.name} ${ko(q.item)}: ${q.full.why}` }; }
    if (p.kind === 'mat') { const q = O.mat.find((r) => r.item === p.q) || O.mat[0]; return q && q.ok ? { s: T(q) + ex, kind: 'mat', name: `마을 재료 ${ko(q.item)} 1`, z: q } : { bad: `마을 재료: ${q ? q.why : '-'}` }; }
    return { bad: '권하는 부탁 없음' }; },
  all(O, f, ore) { const L = []; for (const q of O.own) if (q.ok) L.push({ s: T(q), kind: isOre(q.item) ? 'ore' : 'own', name: `${ko(q.item)} ${q.n}`, z: q }); for (const q of O.trip) if (q.full.ok && (ore || !isOre(q.item)) && q.min <= 15) L.push({ s: T(q.full), kind: 'trip', name: `${q.name} ${ko(q.item)} ${q.n}`, z: q.full, live: q.live }); for (const q of O.mat) if (q.ok && !q.pend) L.push({ s: T(q) + 4, kind: 'mat', name: `마을 재료 ${ko(q.item)} 1`, z: q }); return L.filter(f || (() => true)).sort((a, b) => a.s - b.s); },
  fast(O) { const a = C.now(O), b = C.all(O)[0]; return !b ? a : a.bad || b.s < a.s ? b : a; },
  fastOre(O) { const a = C.now(O), b = C.all(O, null, true)[0]; return !b ? a : a.bad || b.s < a.s ? b : a; },   // 이웃 광석까지
  skip(O) { const a = C.now(O), p = O.pick; if (!a.bad || !p || !p.noWay) return a; const L = O.trip.filter((q) => q.full.ok && !isOre(q.item) && !['fish'].includes(q.item) && q.min <= 15); const m = Math.min(...L.map((q) => q.min)), q = L.filter((r) => r.min === m).sort((x, y) => T(x.full) - T(y.full))[0]; return q ? { s: T(q.full), kind: 'trip', name: `${q.name} ${ko(q.item)} ${q.n}`, z: q.full, live: q.live } : a; },   // 칸이 길을 못 대는 부탁(소금 · 가죽 · 고기)이면 가장 가까운 이웃 부탁으로
  part(O) { const p = O.pick, a = C.now(O); if (!p || p.kind !== 'trip') return a; const q = O.trip.find((r) => r.vid === p.q.vid && r.item === p.q.item); return q && q.one && q.one.ok ? { s: Math.min(T(q.one) + (p.vvOpen ? 4 : 0), a.bad ? 1e9 : a.s), kind: 'trip', name: `${q.name} ${ko(q.item)} 1(일부)`, z: q.one, live: q.live } : a; },
  fastPart(O) { const a = C.fast(O), b = O.trip.filter((q) => q.one && q.one.ok && !isOre(q.item) && q.min <= 15).map((q) => ({ s: T(q.one), kind: 'trip', name: `${q.name} ${ko(q.item)} 1(일부)`, z: q.one, live: q.live })).sort((x, y) => x.s - y.s)[0]; return b && (a.bad || b.s < a.s) ? b : a; },
  fastSmall(O) { const a = C.fast(O), b = C.small(O); return b.bad ? a : a.bad || b.s < a.s ? b : a; },
  small(O) { const a = C.now(O), b = O.small.filter((r) => r.ok && (r.item === 'wood' || r.item === 'stone')).map((r) => ({ s: T(r) + 4, kind: 'small', name: `마을 재료 ${ko(r.item)} 1`, z: r })).sort((x, y) => x.s - y.s)[0]; return b && (a.bad || b.s < a.s) ? b : a; },
};
function run(P, how) {   // P = 세계 셋의 같은 마을
  let t = T(P[0].arr); const why = [];
  for (let i = 0; i < P.length; i++) { const c = C[how](P[i]); if (i) t = Math.max(t, CLOSE[i - 1]);
    if (c.bad) { why.push(c.bad); continue; }
    const end = t + c.s; if (c.kind === 'ore' && end > CLOSE[i] && P[i + 1] && t + T(P[i].pickaxe) > CLOSE[i]) { const d = C[how](P[i + 1]); if (!d.bad && CLOSE[i] + d.s < end) return Object.assign({}, d, { min: (CLOSE[i] + d.s) / 60, ph: i + 1, from: c.name, why }); }
    return Object.assign({}, c, { min: end / 60, ph: i, why }); }
  return { min: Infinity, why, kind: 'none' };
}
const load = (n) => { const f = path.join(D, n + '.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : null; };
if (require.main === module) for (const [name, fs3] of Object.entries(SEA)) { if (process.env.ONLY && !name.includes(process.env.ONLY)) continue;
  const W = fs3.map(load); if (W.some((w) => !w)) { console.log(`\n## ${name} — 산출 모자람`); continue; }
  const ids = Object.keys(W[0].V), M = {}; for (const h of ['now', 'fast', 'fastOre', 'skip', 'part', 'small', 'fastPart', 'fastSmall']) M[h] = Object.fromEntries(ids.map((i) => [i, run(W.map((w) => w.V[i]), h)]));
  const cnt = (h) => [10, 20, 30, 45, 60].map((m) => ids.filter((i) => M[h][i].min <= m).length), N = ids.length;
  console.log(`\n## ${name}(${W[0].day.toFixed(0)}일) — 마을 ${N} · 부탁 걸린 마을 ${W.map((w) => ids.filter((i) => w.V[i].rows.length).length).join(' → ')} · 집터 있는 마을 ${W.map((w) => ids.filter((i) => w.V[i].site && !w.V[i].site.pend && w.V[i].site.lack.length).length).join(' → ')}`);
  for (const [h, l] of [['now', '지금'], ['skip', '못 대는 부탁이면 이웃으로'], ['fast', '㉠ 짧은 것부터(이웃 물고기까지)'], ['fastOre', '㉠ + 이웃 광석까지'], ['fastPart', '㉠ + ㉡'], ['fastSmall', '㉠ + ㉢'], ['part', '㉡ 이웃 부탁 일부만'], ['small', '㉢ 제 마을 작은 일']]) console.log(`| ${l} | ${cnt(h).join(' | ')} | ${ids.filter((i) => M[h][i].min === Infinity).length} | 가운데 ${MD(ids.map((i) => M[h][i].min)).toFixed(1)} |`);
  const EAT = /가을|겨울/.test(name) ? 2.1 : 1, eat = (i) => { const m = M.now[i], w = m.ph ? CLOSE[m.ph - 1] / 60 : 0; return m.min === Infinity ? m.min : w + (m.min - w) * EAT; }; console.log(`| 지금 + 먹는 일 어림(×${EAT}) | ${[10, 20, 30, 45, 60].map((m) => ids.filter((i) => eat(i) <= m).length).join(' | ')} | ${ids.filter((i) => M.now[i].min === Infinity).length} | 가운데 ${MD(ids.map(eat)).toFixed(1)} |`);
  console.log('| 60분 넘음(어림):', ids.filter((i) => eat(i) > 60).map((i) => W[0].V[i].name).join(' ') || 0);
  const K = {}; for (const i of ids) K[M.now[i].kind] = (K[M.now[i].kind] || 0) + 1; console.log('첫 일 갈래', JSON.stringify(K), '· 들어온 순간 바로 권한 마을', ids.filter((i) => M.now[i].ph === 0).length, '· 거둬진 이웃 부탁', ids.filter((i) => M.now[i].kind === 'trip' && !M.now[i].live).map((i) => W[0].V[i].name).join(' ') || 0);
  console.log('30분 넘음:'); for (const i of ids.filter((i) => M.now[i].min > 30).sort((a, b) => M.now[b].min - M.now[a].min)) { const m = M.now[i], O = W[m.ph || 0].V[i]; console.log(`  ${O.name} ${m.min === Infinity ? '없음' : m.min.toFixed(1)} · ${m.name || ''} ${m.z ? '걸음 ' + Math.round(m.z.st || 0) + ' ' + (m.z.log || '').slice(0, 170) : ''} ${m.why.join(' / ')} · ㉠ ${M.fast[i].min.toFixed(1)}(${M.fast[i].name}) +광석 ${M.fastOre[i].min.toFixed(1)}(${M.fastOre[i].name}) ㉡ ${M.part[i].min.toFixed(1)} ㉢ ${M.small[i].min.toFixed(1)}`); }
  const miss = ids.map((i) => [i, M.now[i].min - M.fast[i].min]).filter((q) => q[1] > 1).sort((a, b) => b[1] - a[1]); console.log(`더 빠른 것이 있는데 다른 것을 권함(1분 넘게): ${miss.length}곳`); for (const [i, d] of miss.slice(0, VB ? 99 : 15)) console.log(`  ${W[0].V[i].name}: 권함 ${M.now[i].name || '없음'} ${M.now[i].min.toFixed(1)}분 ↔ ${M.fast[i].name} ${M.fast[i].min.toFixed(1)}분(${M.fast[i].kind})`);
}
module.exports = { C, run, load, SEA, SP, CLOSE, T, ko };
