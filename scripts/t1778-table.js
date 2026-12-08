// (@regress 없음 — 표 스크립트 · 제품 무접촉 · T1778 할 일 2 ~ 4) Ⓑ 판 폴더(probe · leave74 · food70 · farm78)에서 셋
// ⚠ 탐침의 `off`(productionFormulaOff)는 참 = 식 끔이라, 0(거짓)이 정상이다 — 0 인 항 셈에서 뺀다.
// 쓰는 법: node scripts/t1778-table.js <판 폴더> <내보낼 폴더> [T1770 cuts.json]
'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const [DIR, OUTD, CUTS] = process.argv.slice(2);
const gz = (f) => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(DIR, f))));
const P = gz('probe.json.gz'), ci = Object.fromEntries(P.cols.map((c, i) => [c, i]));
const pr = new Map(); for (const r of P.rows) pr.set(P.names[r[ci.v]] + '|' + r[ci.d], r);
const lv = new Map(); for (const r of gz('leave74.json.gz').rows) lv.set(r.v + '|' + r.d, r);
const fd = new Map(); for (const r of gz('food70.json.gz').rows) fd.set(r.v + '|' + r.d, r);
const fm = new Map(); for (const r of gz('farm78.json.gz').rows) fm.set(r.v + '|' + r.d, r);
const VILS = [...new Set(P.names)];
const GR = new Set(['food', 'wheat', 'rice', 'barley', 'millet', 'bean', 'beans', 'soybean']);   // 밭 · 농부 산출(조리식은 옮김이라 뺀다)
const grain = (f) => { let s = 0; for (const [k, e] of Object.entries((f && f.prod) || {})) if (GR.has(k)) s += e; return s; };
const prodAll = (f) => { let s = 0; for (const e of Object.values((f && f.prod) || {})) s += e; return s; };
const R2 = (x) => x == null || !isFinite(x) ? null : Math.round(x * 100) / 100;
const season = (d) => d <= 91 ? '봄' : d <= 183 ? '여름' : d <= 274 ? '가을' : d <= 364 ? '겨울' : '봄2';
const med = (a) => { const b = a.filter((x) => x != null && isFinite(x)).sort((p, q) => p - q); return b.length ? b[Math.floor(b.length / 2)] : null; };
fs.mkdirSync(OUTD, { recursive: true });
const L = [];
// ── 1. 어촌8 날 315 ~ 340 ──
L.push('## 1. 어촌8 날 315 ~ 340', '', '| 날 | 사람 | 농부 · 어부 · 사냥 · 채집 | 곡식 ÷ N | 농부 곱 항 루프 사람 | 지력 | 숙련 | 도구 | 투입 | 논 | 개간 | 포만 | 0 인 항 | 1.5 × 곱 합 | 석기 아침 → 저녁 | 도구 의존 |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (let d = 315; d <= 340; d++) {
  const m = fm.get('어촌8|' + d), f = fd.get('어촌8|' + d); if (!m) continue;
  const F = m.f, n = F ? F.n : 0, av = (k) => F && F.sum[k] != null ? R2(F.sum[k] / n) : '—';
  L.push(`| ${d} | ${m.N} | ${m.job.join(' · ')} | ${R2(grain(f) / Math.max(1, m.N))} | ${n} | ${av('land')} | ${av('skill')} | ${av('tool')} | ${av('inp')} | ${av('paddy')} | ${av('clear')} | ${av('sat')} | ${F ? (JSON.stringify(Object.fromEntries(Object.entries(F.zero).filter(([k]) => k !== 'off'))) || '{}') : '—'} | ${F ? F.base : '—'} | ${m.T0[0]} → ${m.T1[0]} | ${m.td} |`);
}
// ── 2. 농부 > 0 인데 곡식 0 ──
const z = []; const zBy = {};
for (const v of VILS) for (let d = 1; d <= 400; d++) {
  const m = fm.get(v + '|' + d), f = fd.get(v + '|' + d); if (!m || !f) continue;
  if (!(m.job[0] > 0) || grain(f) > 1e-9) continue;
  const F = m.f; let why = F ? (Object.keys(F.zero).filter((k) => k !== 'off' && F.zero[k] === F.n).join('+') || (F.base0 === F.n ? '곱 0' : '곱 모두 양수')) : '농부 루프 0(일 안 함)';
  z.push([v, d, season(d), m.job[0], why]); const k = v + '|' + season(d) + '|' + why; zBy[k] = (zBy[k] || 0) + 1;
}
L.push('', '## 2. 농부 > 0 인데 곡식 0 인 마을-날', '', `합 ${z.length} · 마을 ${new Set(z.map((x) => x[0])).size}`, '', '| 마을 | 철 | 0 이 된 항 | 마을-날 |', '|---|---|---|---|');
for (const [k, n] of Object.entries(zBy).sort((a, b) => b[1] - a[1])) { const [v, s, w] = k.split('|'); L.push(`| ${v} | ${s} | ${w} | ${n} |`); }
// 농부 0 · 곡식 0(일꾼이 옮긴 날) 도 같이 센다(꼴 다름)
let z0 = 0; const z0v = new Set(); for (const v of VILS) for (let d = 1; d <= 400; d++) { const m = fm.get(v + '|' + d), f = fd.get(v + '|' + d), mp = fm.get(v + '|' + (d - 1)), fp = fd.get(v + '|' + (d - 1)); if (m && f && mp && fp && m.job[0] === 0 && grain(f) < 1e-9 && grain(fp) > 0) { z0++; z0v.add(v); } }
L.push('', `(따로) 곡식이 > 0 에서 0 으로 간 날에 농부도 0 인 마을-날: ${z0} · 마을 ${z0v.size}`);
// ── 3. 들여옴 ──
const SIX = ['광산5', '농촌11', '농촌17', '어촌8', '광산6', '농촌10'];
const impRow = (vs, a, b) => { let act = 0, ema = 0, n = 0; for (const v of vs) for (let d = a; d <= b; d++) { const m = fm.get(v + '|' + d), m2 = fm.get(v + '|' + (d + 1)); if (!m || !m2) continue; act += (m2.I0 - m.I0); ema += m.E0; n += Math.max(1, m.N); } return n ? [act / n, ema / n] : [null, null]; };
const SEAS = [['봄', 2, 91], ['여름', 92, 183], ['가을', 184, 274], ['겨울', 275, 364], ['봄2', 365, 399]];
L.push('', '## 3. 들여옴 — 실제(tradeStats.foodImported 날 차) ÷ N ↔ 들여옴 EMA ÷ N(사람-날 가중)', '', '| 마을 | ' + SEAS.map((s) => s[0] + ' 실제 · EMA · 비').join(' | ') + ' | 곳간 0 ~ 몫 꺾임 실제 · EMA · 비 |', '|' + '---|'.repeat(SEAS.length + 2));
const cuts = CUTS ? JSON.parse(fs.readFileSync(CUTS, 'utf8')) : {};
const winRat = {};
for (const v of SIX.concat(['세계'])) {
  const vs = v === '세계' ? VILS : [v];
  const cells = SEAS.map(([s, a, b]) => { const [x, e] = impRow(vs, a, b); if (s === '겨울') winRat[v] = x > 0 ? e / x : (e > 0 ? Infinity : null); return `${R2(x)} · ${R2(e)} · ${x > 0 ? R2(e / x) : (e > 0 ? '∞' : '—')}`; });
  let lag = '—'; const c = cuts[v]; if (c && c.d0 != null && c.dc != null) { const [x, e] = impRow(vs, Math.min(c.d0, c.dc), Math.max(c.d0, c.dc) - 1); lag = `${R2(x)} · ${R2(e)} · ${x > 0 ? R2(e / x) : (e > 0 ? '∞' : '—')}`; }
  L.push(`| ${v} | ${cells.join(' | ')} | ${lag} |`);
}
// ── 4. P 부풂 ──
const iv = [];
for (const v of VILS) {
  let open = null;
  for (let d = 11; d <= 400; d++) {
    const a = lv.get(v + '|' + d), b = lv.get(v + '|' + (d - 10));
    const up = a && b && b.cntF > 0 && a.cntF > 1.2 * b.cntF;
    if (up && !open) open = { v, a: d, b: d }; else if (up) open.b = d; else if (open) { iv.push(open); open = null; }
  }
  if (open) iv.push(open);
}
for (const x of iv) {
  let best = null, e0 = false;
  for (let d = x.a; d <= x.b; d++) {
    const l = lv.get(x.v + '|' + d); let s = 0, n = 0; for (let k = d - 6; k <= d; k++) { const f = fd.get(x.v + '|' + k); if (f) { s += prodAll(f); n++; } }
    const act = n ? s / n : 0, r = act > 0 ? l.P / act : null; if (r != null && (best == null || r > best)) best = r;
    const p = pr.get(x.v + '|' + d); if (p && p[ci.fe] < 1) e0 = true;
  }
  x.r = best; x.e0 = e0;
}
L.push('', '## 4. P 부풂 — 열흘 사이 식량 일꾼(leave74 cntF)이 20 % 넘게 는 마을-구간', '', `구간 ${iv.length} · 마을 ${new Set(iv.map((x) => x.v)).size} · 구간마다 가장 큰 P ÷ 실제 생산 7날 평균: 가운데 ${R2(med(iv.map((x) => x.r)))} · 가장 큰 ${R2(Math.max(...iv.map((x) => x.r || 0)))} · 곳간 0 과 겹친 구간 ${iv.filter((x) => x.e0).length}(그 가운데 가운데 ${R2(med(iv.filter((x) => x.e0).map((x) => x.r)))})`, '', '| 마을 | 날 | P ÷ 실제(가장 큰) | 곳간 0 겹침 |', '|---|---|---|---|');
for (const x of iv.sort((p, q) => (q.r || 0) - (p.r || 0)).slice(0, 25)) L.push(`| ${x.v} | ${x.a} ~ ${x.b} | ${R2(x.r)} | ${x.e0 ? '○' : ''} |`);
fs.writeFileSync(path.join(OUTD, 'tables.md'), L.join('\n') + '\n');
fs.writeFileSync(path.join(OUTD, 'tables.json'), JSON.stringify({ z, zBy, z0, iv, winRat }));
console.log(L.join('\n'));
