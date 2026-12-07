// (@regress 없음 — 표 스크립트 · 제품 무접촉 · T1781 할 일 3 ~ 4 · 덧붙임) Ⓑ 판 폴더(job81 · farm78)에서 표
// 쓰는 법: node scripts/t1781-table.js <판 폴더> <내보낼 폴더>
//   한 사람 몫 = 그 일의 그날 생산 버퍼 식량 등가(JOBS output · byproduct 품목) ÷ 그 일 사람 — 날 값과 뒤 30날 값(생산 합 ÷ 사람-날 합).
//   큰 일 → 작은 일 = 옮긴 날의 뒤 30날 한 사람 몫이 옛 일 > 2 × 새 일(두 일 다 식량 일). 거꾸로 = 새 일 > 2 × 옛 일.
//   곳간 0 겹침 = 그날 저녁(옮기기 앞) 곳간 식량 등가 < 사람 수(하루치 밑).
'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const [DIR, OUTD] = process.argv.slice(2);
const gz = (f) => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(DIR, f))));
const J = gz('job81.json.gz');
const fm = new Map(); for (const r of gz('farm78.json.gz').rows) fm.set(r.v + '|' + r.d, r);
const FOOD = ['farmer', 'fisher', 'hunter', 'forager'];
const KO = { farmer: '농부', fisher: '어부', hunter: '사냥꾼', forager: '채집꾼', lumberjack: '나무꾼', miner: '광부', mason: '석공', smith: '대장장이', cook: '요리사', tailor: '재봉사', warrior: '전사', armorsmith: '갑옷장' };
const ko = (j) => KO[j] || j;
const R2 = (x) => x == null || !isFinite(x) ? null : Math.round(x * 100) / 100;
const season = (d) => d <= 91 ? '봄' : d <= 183 ? '여름' : d <= 274 ? '가을' : d <= 364 ? '겨울' : '봄2';
const row = new Map(); for (const r of J.rows) row.set(r.v + '|' + r.d, r);
const VILS = [...new Set(J.rows.map((r) => r.v))];
const swBy = new Map(); for (const s of J.sw) { const k = s.v + '|' + s.d; (swBy.get(k) || swBy.set(k, []).get(k)).push(s); }
const bnBy = new Map(); for (const s of J.born) { const k = s.v + '|' + s.d; (bnBy.get(k) || bnBy.set(k, []).get(k)).push(s); }
const dnBy = new Map(); for (const s of J.dn) { const k = s.v + '|' + s.d; (dnBy.get(k) || dnBy.set(k, []).get(k)).push(s); }
const dayPH = (r, j) => { const n = (r && r.c[j]) || 0; return n > 0 ? ((r.prod && r.prod[j]) || 0) / n : null; };
function ph30(v, d, j) { let p = 0, n = 0; for (let t = d - 29; t <= d; t++) { const r = row.get(v + '|' + t); if (!r) continue; n += r.c[j] || 0; p += (r.prod && r.prod[j]) || 0; } return n > 0 ? p / n : null; }
const L = [];
L.push('# T1781 표 — 직업을 바꾸는 줄 · 읽은 값 · 옮김(Ⓑ 판 · 시드 1020 · 400날)', '');
L.push('## 0. 이 판틀의 손잡이(탐침이 모듈 안에서 읽은 값)', '', '```', JSON.stringify(J.flags), '```', '', `switchNPCJob 부르는 줄 ${J.callLines} · 탐침 줄 ${J.rows.length} · 옮김 ${J.sw.length} · 내줄 사람 고름 ${J.dn.length} · 출생 ${J.born.length}`, '');
// 옮김 갈래 합
const labC = {}; for (const s of J.sw) { const k = s.lab + ' · ' + (s.br || '-'); labC[k] = (labC[k] || 0) + 1; }
L.push('## 1. 옮김을 부른 줄 · 피커 갈래(400날 · 51 마을)', '', '| 줄 · 갈래 | 옮김 |', '|---|---|'); for (const [k, n] of Object.entries(labC).sort((a, b) => b[1] - a[1])) L.push(`| ${k} | ${n} |`);
const pairC = {}; for (const s of J.sw) { const k = ko(s.o) + ' → ' + ko(s.n) + ' (' + s.lab + ')'; pairC[k] = (pairC[k] || 0) + 1; }
L.push('', '| 옛 일 → 새 일 (줄) | 옮김 |', '|---|---|'); for (const [k, n] of Object.entries(pairC).sort((a, b) => b[1] - a[1]).slice(0, 25)) L.push(`| ${k} | ${n} |`);
const bC = {}; for (const s of J.born) { const k = ko(s.j) + ' · ' + s.br; bC[k] = (bC[k] || 0) + 1; }
L.push('', '| 출생 일 · 갈래 | 사람 |', '|---|---|'); for (const [k, n] of Object.entries(bC).sort((a, b) => b[1] - a[1]).slice(0, 15)) L.push(`| ${k} | ${n} |`);
// 2. 다섯 마을-날 ±10
const FIVE = [['어촌12', 48], ['어촌8', 330], ['농촌9', 350], ['어촌12', 361], ['광산5', 373]];
const out = { five: [], big: null };
L.push('', '## 2. 다섯 마을-날 ±10날', '', '열: 곳간 날(식량 등가 ÷ 사람) · 일 사람 농/어/사/채 · 자리 농/어 · 값 food/fish(w 는 0.05 ~ 200 으로 자름) · 한 사람 몫 날(뒤 30날) 농/어 · 박자(간격 × 번 · 오늘 전환 날?) · 옮김 · 출생', '');
for (const [v, d0] of FIVE) {
  L.push(`### ${v} 날 ${d0}`, '', `땅: ${JSON.stringify((row.get(v + '|0') || {}).land || null)}`, '', '| 날 | 사람 | 곳간 날 | 농/어/사/채 | 자리 농/어 | food/fish 값 | 농 몫 | 어 몫 | 박자 | 옮김(줄 · 갈래 · 옛 → 새) | 출생 | 피커 표 · 내줄 사람 값 |', '|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (let d = d0 - 10; d <= d0 + 10; d++) {
    const r = row.get(v + '|' + d); if (!r) continue;
    const sws = swBy.get(v + '|' + d) || [], bns = bnBy.get(v + '|' + d) || [], dns = dnBy.get(v + '|' + d) || [];
    const c = r.c;
    const swS = sws.map((s) => `${s.lab}·${s.br} ${ko(s.o)}→${ko(s.n)}`).join(' / ');
    const bS = bns.map((s) => ko(s.j)).join(' ');
    const dS = dns.map((x) => `need ${ko(x.need)} [${(x.op || []).map((o) => ko(o[0]) + ' ' + o[1]).join(', ')}] 내줌 ${ko(x.from)} ${x.cost} · 일마다 가장 싼 ${JSON.stringify(x.mins)}`).join(' / ');
    L.push(`| ${d} | ${r.N} | ${R2(r.fe / Math.max(1, r.N))} | ${c.farmer || 0}/${c.fisher || 0}/${c.hunter || 0}/${c.forager || 0} | ${r.cap.farmer}/${r.cap.fisher} | ${r.p.food}/${r.p.fish} | ${R2(dayPH(r, 'farmer'))} (${R2(ph30(v, d, 'farmer'))}) | ${R2(dayPH(r, 'fisher'))} (${R2(ph30(v, d, 'fisher'))}) | ${r.iv}×${r.mult}${r.swd ? ' ●' : ''} | ${swS} | ${bS} | ${dS} |`);
  }
  // 농부가 떠난 날들
  const moves = []; for (let d = d0 - 10; d <= d0 + 10; d++) for (const s of (swBy.get(v + '|' + d) || [])) if (s.o === 'farmer') moves.push({ d, to: s.n, lab: s.lab, br: s.br, f30: R2(ph30(v, d, 'farmer')), t30: R2(ph30(v, d, s.n)), fDay: R2(dayPH(row.get(v + '|' + d), 'farmer')), tDay: R2(dayPH(row.get(v + '|' + d), s.n)) });
  out.five.push({ v, d0, moves });
  L.push('', `농부가 떠난 옮김: ${moves.length ? moves.map((m) => `날 ${m.d} → ${ko(m.to)} (${m.lab}·${m.br}) 농 몫 30날 ${m.f30} ↔ ${ko(m.to)} ${m.t30} · 그날 ${m.fDay} ↔ ${m.tDay}`).join(' / ') : '없음'}`, '');
}
// 3. 큰 일 → 작은 일 세기
const big = { vd: new Set(), ppl: 0, byLab: {}, bySeason: {}, empty: 0, emptyVD: new Set(), pairs: {} };
const rev = { vd: new Set(), ppl: 0, byLab: {}, bySeason: {}, empty: 0, emptyVD: new Set(), pairs: {} };
let foodMoves = 0, unk = 0;
for (const s of J.sw) {
  if (!FOOD.includes(s.o) || !FOOD.includes(s.n)) continue;
  foodMoves++;
  const a = ph30(s.v, s.d, s.o), b = ph30(s.v, s.d, s.n);
  if (a == null || b == null) { unk++; continue; }
  const r = row.get(s.v + '|' + s.d), empty = r && r.fe < r.N;
  for (const [cond, T] of [[a > 2 * b, big], [b > 2 * a, rev]]) {
    if (!cond) continue;
    T.vd.add(s.v + '|' + s.d); T.ppl++;
    const lk = s.lab + '·' + s.br; T.byLab[lk] = (T.byLab[lk] || 0) + 1;
    const se = season(s.d); T.bySeason[se] = (T.bySeason[se] || 0) + 1;
    if (empty) { T.empty++; T.emptyVD.add(s.v + '|' + s.d); }
    const pk = ko(s.o) + '→' + ko(s.n); T.pairs[pk] = (T.pairs[pk] || 0) + 1;
  }
}
const fmtT = (T) => ({ villageDays: T.vd.size, people: T.ppl, byLab: T.byLab, bySeason: T.bySeason, emptyPeople: T.empty, emptyVillageDays: T.emptyVD.size, pairs: T.pairs });
out.big = fmtT(big); out.rev = fmtT(rev); out.foodMoves = foodMoves; out.unknown = unk;
L.push('## 3. 식량 일 → 식량 일 옮김에서 한 사람 몫(뒤 30날)이 2배 넘게 큰 일 → 작은 일', '', `식량 일끼리 옮김 ${foodMoves}(몫을 못 잰 것 ${unk} — 한 쪽 일에 30날 사람 0)`, '',
  '| | 마을-날 | 사람 | 곳간 하루치 밑 겹침(사람 · 마을-날) | 줄 · 갈래 | 철 | 옛 → 새 |', '|---|---|---|---|---|---|---|',
  `| 큰 → 작은 | ${big.vd.size} | ${big.ppl} | ${big.empty} · ${big.emptyVD.size} | ${JSON.stringify(big.byLab)} | ${JSON.stringify(big.bySeason)} | ${JSON.stringify(big.pairs)} |`,
  `| 거꾸로(작은 → 2배 넘는 큰) | ${rev.vd.size} | ${rev.ppl} | ${rev.empty} · ${rev.emptyVD.size} | ${JSON.stringify(rev.byLab)} | ${JSON.stringify(rev.bySeason)} | ${JSON.stringify(rev.pairs)} |`, '');
// 4. 도구: 하룻밤에 제 도구 반 넘게 나감
const nights = [];
for (const v of VILS) for (let d = 1; d < 400; d++) {
  const a = fm.get(v + '|' + d), b = fm.get(v + '|' + (d + 1)); if (!a || !b || !a.T1 || !b.T0) continue;
  const t1 = a.T1[0], t0 = b.T0[0]; if (t1 > 1 && t0 < t1 * 0.5) nights.push({ v, d, t1: R2(t1), t0: R2(t0) });
}
const carOf = (v, d) => J.car.filter((k) => k.from === v && k.dep >= d - 1 && k.dep <= d + 1);
const TL = J.tl.map((t) => { try { return JSON.parse(t.s); } catch (e) { return null; } }).filter(Boolean);
const isTool = (r) => /tool/.test(r || '');
//   거래 장부: 남의 캐러밴이 이 마을에 와서 사 간 도구(to = 이 마을 · bought = 도구) + 이 마을 캐러밴이 실어 낸 도구(from = 이 마을 · sent = 도구)
const tlOf = (v, d) => TL.filter((r) => (r.day === d || r.day === d + 1) && ((r.to === v && r.bought && isTool(r.bought.res)) || (r.from === v && r.sent && isTool(r.sent.res))));
const tlAmt = (v, rs) => rs.reduce((s, r) => s + (r.to === v && r.bought && isTool(r.bought.res) ? r.bought.amt : 0) + (r.from === v && r.sent && isTool(r.sent.res) ? r.sent.amt : 0), 0);
L.push('## 4. 하룻밤에 제 석기 반 넘게 나간 마을-밤(저녁 T1 ↔ 이튿날 아침 T0 · 석기 > 1 인 마을)', '', `합 ${nights.length} 마을-밤 · 마을 ${new Set(nights.map((n) => n.v)).size}`, '', '| 마을 | 밤(날 → 날+1) | 석기 저녁 → 아침 | 거래 장부(남이 와서 사 감 / 내가 실어 냄) | 장부 도구 양 | 그 밤 떠난 캐러밴의 석기 짐 |', '|---|---|---|---|---|---|');
let carExplained = 0;
let tlExplained = 0; const soldFor = {}, buyers = {};
for (const n of nights) { const cs = carOf(n.v, n.d + 1).concat(carOf(n.v, n.d)).filter((x, i, a) => a.indexOf(x) === i); const tq = cs.reduce((s, k) => s + k.tools.filter((t) => t[0] === 'tool').reduce((u, t) => u + (t[1] || 0), 0), 0); if (tq >= (n.t1 - n.t0) * 0.5) carExplained++;
  const rs = tlOf(n.v, n.d), ta = tlAmt(n.v, rs); n.tl = R2(ta); if (ta >= (n.t1 - n.t0) * 0.5) { tlExplained++; for (const r of rs) if (r.to === n.v) { const k = r.sent && r.sent.res; soldFor[k] = (soldFor[k] || 0) + 1; buyers[r.from] = (buyers[r.from] || 0) + 1; } }
  L.push(`| ${n.v} | ${n.d} → ${n.d + 1} | ${n.t1} → ${n.t0} | ${rs.map((r) => r.to === n.v ? `날 ${r.day} ${r.from} 가 ${r.sent && r.sent.res} ${r.sent && r.sent.amt} 를 가져와 도구 ${r.bought.amt} 사 감` : `날 ${r.day} 내가 도구 ${r.sent.amt} 실어 ${r.to} 로(받아 옴 ${r.bought ? r.bought.res + ' ' + r.bought.amt : '—'})`).join(' / ') || '—'} | ${R2(ta)} | ${cs.map((k) => `#${k.id} 떠남 ${k.dep} → ${k.to} 석기 ${JSON.stringify(k.tools)}`).join(' / ') || '—'} |`); }
out.tlExplained = tlExplained; out.soldFor = soldFor; out.buyers = buyers;
L.push('', `거래 장부(남이 와서 사 간 도구 + 내가 실어 낸 도구)가 나간 양의 반 넘게를 설명한 밤 ${tlExplained} / ${nights.length} · 그 밤 들어온 값(사 간 쪽이 가져온 것) ${JSON.stringify(soldFor)} · 사 간 마을 ${JSON.stringify(buyers)}`);
out.nights = nights; out.carExplained = carExplained;
L.push('', `캐러밴 석기 짐이 나간 양의 반 넘게를 설명한 밤 ${carExplained} / ${nights.length}`, '');
// 어촌8 날 335 ~ 360 도구 몫 · 거래 장부
L.push('### 어촌8 날 335 ~ 360 석기 · 도구 쓰는 사람 · 한 사람 석기 · 도구 값', '', '| 날 | 아침 → 저녁 석기 | 도구 쓰는 사람 | 사람당 | 농/어 | 도구 값 | 곳간 날 |', '|---|---|---|---|---|---|---|');
for (let d = 335; d <= 360; d++) { const a = fm.get('어촌8|' + d), r = row.get('어촌8|' + d); if (!a || !r) continue; L.push(`| ${d} | ${a.T0[0]} → ${a.T1[0]} | ${r.deps} | ${R2(a.T1[0] / Math.max(1, r.deps))} | ${r.c.farmer || 0}/${r.c.fisher || 0} | ${r.p.tool} | ${R2(r.fe / Math.max(1, r.N))} |`); }
const tl8 = J.tl.filter((t) => t.d >= 330 && t.d <= 360 && /어촌8/.test(t.s));
L.push('', '어촌8 이 든 도구 거래 장부 줄(날 330 ~ 360):', '', ...tl8.map((t) => '- 날 ' + t.d + ': `' + t.s.slice(0, 600) + '`'), '');
out.tl8 = tl8; out.car8 = J.car.filter((k) => (k.from === '어촌8' || k.to === '어촌8') && k.dep >= 330 && k.dep <= 350);
fs.mkdirSync(OUTD, { recursive: true });
fs.writeFileSync(path.join(OUTD, 'tables.md'), L.join('\n') + '\n');
fs.writeFileSync(path.join(OUTD, 'tables.json'), JSON.stringify(out, null, 1));
console.log(L.join('\n'));
