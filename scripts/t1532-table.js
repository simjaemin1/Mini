#!/usr/bin/env node
'use strict';
// (@regress 없음 — 러너 밖 · T1532 할 일 1 표 · 계측 JSON 만 읽는다 · 판을 돌리거나 수를 제품에 되먹이지 않는다)
// === scripts/t1532-table.js — 수출 주조는 팔릴 것만: 마을마다 부은 청동 ↔ 내보낸 무기 · 못 판 칼 ==========
//   쓰는 법: node scripts/t1532-table.js <판 뿌리>… [--json <요약.json>] [--top N]
//     판 뿌리 = `lab-<팔>-<시드>/` 자리들 — 판마다 t1398 관찰기(`band.json` — 주조 · 무기 교역 장부) · t1449 관찰기(`t1449.json` — 마을마다 열흘마다 전사 · 근접검 · 청동).
//   부은 청동 = Σ 주조 산출 × 청동 몫(`casts[].bronze` — T1344 장부가 세는 그 청동 근접검) · 내보낸 무기 = 그 마을이 판 무기 낱개
//     (교역 장부 `tradeLog` — 제 캐러밴이 판 짐 `sent` · `sent2` · 바구니 판 몫 + 찾아온 캐러밴에 판 되사 가는 짐 `bought` · 바구니 받아 간 짐 `retBasket`).
//   못 판 칼 = 판 끝 부은 마을(주조가 한 번이라도 선 마을)마다 max(0, 청동 근접검 − 전사)의 합(t1449 관찰기 칸 B · W) · 세계 합(T1449 셈)도 곁에 —
//     T1532 ② 켬이면 사 온 칼도 청동으로 세므로 세계 합에는 산 마을이 쥔 청동이 든다(끔 · wab 판에서는 그 칼이 석검으로 섞여 안 보였다).
//   세계 병기고 청동 % · 석검 : 동검 · 절반 넘는 마을 · 인구 끔비 · 빈 마을은 T1449 표(`scripts/t1449-table.js` — T1407 표의 정의)가 낸다(정의 사본 0).
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2);
const opt = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : null);
const TOP = +(opt('--top') || 4);
const roots = args.filter((a, i) => !a.startsWith('--') && !['--json', '--top'].includes(args[i - 1]));
const f0 = (x) => (x == null || !isFinite(x) ? '—' : Math.round(x).toLocaleString('en-US'));
function one(dir) {
  const bf = path.join(dir, 'band.json'), tf = path.join(dir, 't1449.json');
  if (!fs.existsSync(bf) || !fs.existsSync(tf)) return null;
  const B = JSON.parse(fs.readFileSync(bf, 'utf8')), T = JSON.parse(fs.readFileSync(tf, 'utf8'));
  const cast = {}, sold = {};
  for (const c of B.casts || []) cast[c.village] = (cast[c.village] || 0) + (+c.bronze || 0);
  const add = (v, x) => { if (v && x > 0) sold[v] = (sold[v] || 0) + x; };
  for (const t of B.trades || []) {
    if (Array.isArray(t.basket)) {   // 바구니 줄(T1136) — 판 짐 = basket · 받아 간 짐 = retBasket(`sent` · `bought` 는 그 첫 칸 얼굴이라 안 센다)
      for (const x of t.basket) if (x.res === 'weapon') add(t.from, +x.amt || 0);
      for (const x of t.retBasket || []) if (x.res === 'weapon') add(t.to, +x.amt || 0);
      continue;
    }
    if (t.sent && t.sent.res === 'weapon') add(t.from, +t.sent.amt || 0);
    if (t.sent2 && t.sent2.res === 'weapon') add(t.from, +t.sent2.amt || 0);
    if (t.bought && t.bought.res === 'weapon') add(t.to, +t.bought.amt || 0);
  }
  const C = (c) => T.vcols.indexOf(c), days = Object.keys(T.day).map(Number).sort((a, b) => a - b), dN = days[days.length - 1], rows = T.day[dN];
  const end = {}; let unsold = 0;
  (rows || []).forEach((x, i) => { if (!x) return; const n = T.names[i], u = Math.max(0, x[C('B')] - x[C('W')]); end[n] = { B: x[C('B')], W: x[C('W')], S: x[C('S')], N: x[C('N')], U: u }; unsold += u; });
  let unsoldCast = 0; for (const [n, e] of Object.entries(end)) if ((cast[n] || 0) > 0) unsoldCast += e.U;   // 부은 마을이 쥔 것만(사 온 마을이 쥔 청동은 뺀다 — ② 켬이면 사 온 칼도 청동으로 센다)
  const names = Array.from(new Set([...Object.keys(cast), ...Object.keys(sold)]));
  const per = names.map((n) => ({ n, cast: cast[n] || 0, sold: sold[n] || 0, end: end[n] || null })).sort((a, b) => b.cast - a.cast);
  // T1566(PM 결정 — T1532 회부 1): 과녁 "청동 몫 절반 넘는 마을 0"은 붓는 마을(주조가 한 번이라도 선 마을) 밖으로 센다 — 정의는 T1449 표(`b > s / 2` · s = 근접검 · b = 청동 근접검)
  const halfNames = Object.entries(end).filter(([, e]) => e.S > 0 && e.B > e.S / 2).map(([n, e]) => ({ n, B: e.B, S: e.S, cast: (cast[n] || 0) > 0 }));
  return { day: dN, castSum: per.reduce((a, x) => a + x.cast, 0), soldSum: per.reduce((a, x) => a + x.sold, 0), unsold, unsoldCast, per, halfAll: halfNames.length, halfOut: halfNames.filter((h) => !h.cast).length, halfNames };
}
const out = {};
for (const r of roots) {
  for (const d of fs.readdirSync(r).filter((x) => /^lab-[a-z]+-\d+$/.test(x)).sort()) {
    const [, arm, seed] = d.split('-'); const x = one(path.join(r, d)); if (!x) continue;
    ((out[path.basename(r)] || (out[path.basename(r)] = {}))[arm] || (out[path.basename(r)][arm] = {}))[seed] = x;
  }
}
const L = [];
for (const [root, arms] of Object.entries(out)) {
  L.push(`#### ${root}`);
  L.push('');
  L.push('| 팔 · 시드 | 부은 청동(세계) | 내보낸 무기(세계) | 못 판 칼 — 부은 마을(판 끝) | 못 판 몫(부은 청동 가운데) | 전사 넘는 청동 — 세계(판 끝 · T1449 셈) | 많이 부은 마을: 부은 청동 ↔ 내보낸 무기 · 끝 청동 / 전사 |');
  L.push('|---|---|---|---|---|---|---|');
  for (const arm of Object.keys(arms).sort()) for (const seed of ['1020', '7', '42']) {
    const x = arms[arm][seed]; if (!x) continue;
    L.push(`| ${arm} · ${seed} | ${f0(x.castSum)} | ${f0(x.soldSum)} | ${f0(x.unsoldCast)} | ${x.castSum > 0 ? f0(100 * x.unsoldCast / x.castSum) + ' %' : '—'} | ${f0(x.unsold)} | ${x.per.slice(0, TOP).map((p) => `${p.n} ${f0(p.cast)} ↔ ${f0(p.sold)}${p.end ? ' · ' + f0(p.end.B) + '/' + p.end.W : ''}`).join(' · ')} |`);
  }
  L.push('');
}
L.push('#### 붓는 마을 밖 절반 넘는 마을(T1566 · 판 끝 · t1449 관찰기 · ★ = 붓는 마을)');
L.push('');
L.push('| 뿌리 · 팔 · 시드 | 절반 넘는 마을(세계) | 붓는 마을 밖 | 이름(청동 근접검 / 근접검) |');
L.push('|---|---|---|---|');
for (const [root, arms] of Object.entries(out)) for (const arm of Object.keys(arms).sort()) for (const seed of ['1020', '7', '42']) {
  const x = arms[arm][seed]; if (!x) continue;
  L.push(`| ${root} · ${arm} · ${seed} | ${x.halfAll} | ${x.halfOut} | ${x.halfNames.map((h) => `${h.cast ? '★' : ''}${h.n} ${f0(h.B)}/${f0(h.S)}`).join(' · ') || '—'} |`);
}
L.push('');
const md = L.join('\n'); console.log(md);
if (opt('--json')) fs.writeFileSync(opt('--json'), JSON.stringify(out, (k, v) => (typeof v === 'number' ? Math.round(v * 10) / 10 : v)) + '\n');   // 작게 — 수는 0.1 까지
