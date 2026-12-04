// (@regress 없음 — 러너 밖 · T1574 표 · 계측 JSON 만 읽는다)
// === scripts/t1574-table.js — T1574 짝 판(옛 지도 ↔ 새 주석 지도, 같은 코드·시드) 표 뽑기 ===
//   node scripts/t1574-table.js [옛판_폴더] [새판_폴더] [나갈_폴더]
//   읽는 것: <판>/curve.json.gz(t1449-vil-curve.cjs) · <판>/t1574.json.gz(t1574-observe.cjs). 판을 돌리지 않는다 · 세계에 아무것도 안 쓴다.
//   내는 것: 표-갈림.md · 표-사람.md · 표-직업.md · 표-곳간.md · 표-교역.md · 요약.json
//   ★마을 이름 = curve.names(서버 장부 이름). t1574.names 는 createWorldV2 시점 이름이라 다르다(순서만 같다) — 안 쓴다.
//   ★한계: 관찰기가 옮김·남 날의 직업을 안 적는다 → 직업은 (날 0 스냅숏 · 직업 바꿈 · 날마다 직업 수 잔차)로 복원한다(표-직업.md 머리에 방법·미상 수).
'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const OLD = process.argv[2] || '/root/t1574runs/old-1020';
const NEW = process.argv[3] || '/root/t1574runs/new-1020';
const OUT = process.argv[4] || path.join(__dirname, '..', '계측', 'T1574_2026-12-03');
fs.mkdirSync(OUT, { recursive: true });
const gz = (f) => JSON.parse(zlib.gunzipSync(fs.readFileSync(f)));
const EPS = 1e-9, ND = 400;
const CN = ['사람', '먹을것', '나무', '주석', '구리', '원석', '근접검', '청동검', '허기', '준사람', '전사', '직업6', '밭칸', '거둔', '먹은', '조리식', '굶어죽음', '자연사', '떠남', '날씨', '풍흉'];
const IVS = [[0, 30], [31, 60], [61, 120], [121, 180], [181, 270], [271, 400]];
const ivOf = (d) => { for (let i = 0; i < IVS.length; i++) if (d >= IVS[i][0] && d <= IVS[i][1]) return i; return IVS.length - 1; };
const ivName = (i) => IVS[i][0] + '–' + IVS[i][1];
const FOCUS = ['농촌11', '농촌21'], FOCUS3 = ['농촌11', '농촌21', '광산5'];
const DAYS_P = [0, 30, 60, 90, 120, 150, 200];
const DAYS_J = [0, 30, 60, 90, 120, 150, 200, 250, 300, 400];

// ---- 읽기 ----
const load = (dir) => {
  const c = gz(path.join(dir, 'curve.json.gz')), t = gz(path.join(dir, 't1574.json.gz'));
  const names = c.names, N = names.length, vi = new Map(names.map((n, i) => [n, i]));
  // ★관찰기 날 0 스냅숏·날 1 옮김 행은 createWorldV2 시절 이름(평원 · 삼림 …)을 쓴다 → 같은 차례의 서버 장부 이름으로 바꾼다.
  const nm0 = new Map(t.names.map((n, i) => [n, names[i]]));
  const rn = (x) => x == null ? x : (nm0.has(x) ? nm0.get(x) : x);
  t.moves = t.moves.map((m) => [m[0], m[1], rn(m[2]), rn(m[3]), ...m.slice(4)]);
  const cur = [], tj = [];   // cur[d][v] · tj[d][v] (d 1..400)
  for (const [d, row] of c.days) cur[d] = row;
  for (const [d, row] of t.days) tj[d] = row;
  const mk = () => Array.from({ length: N }, () => []);
  const trV = mk(), mvV = mk(), jcV = mk();   // [v][d] → 서명 배열
  const push = (a, v, d, s) => { if (v == null || !vi.has(v)) return; const i = vi.get(v); (a[i][d] || (a[i][d] = [])).push(s); };
  for (const [d, r] of t.trades) {
    const s = JSON.stringify({ f: r.from, t: r.to, s: r.sent, b: r.bought, di: r.distance, e: r.escort, ra: r.raided, tr: r.travelDays, n: r.note, rr: r.rerouted, ab: r.abandoned });
    push(trV, r.from, d, s); if (r.to !== r.from) push(trV, r.to, d, s);
  }
  for (const m of t.moves) { const s = JSON.stringify(m); push(mvV, m[2], m[0], s); if (m[3] !== m[2]) push(mvV, m[3], m[0], s); }
  for (const j of t.jobChanges) push(jcV, j[1], j[0], JSON.stringify(j));
  for (const a of [trV, mvV, jcV]) for (const r of a) for (const x of r) if (x) x.sort();
  const px = Array.from({ length: N }, () => []);   // [v] → [[날, [캐시날, 표]]]
  for (let d = 1; d <= ND; d++) for (let v = 0; v < N; v++) { const p = tj[d] && tj[d][v] && tj[d][v][2]; if (p) px[v].push([d, p]); }
  return { c, t, names, N, vi, cur, tj, trV, mvV, jcV, px, land: c.land, day0: t.day0 };
};
const O = load(OLD), W = load(NEW);
if (O.names.join() !== W.names.join()) throw new Error('두 판 마을 이름 다름');
const names = O.names, N = O.N, vi = O.vi;
const eq = (a, b) => (typeof a === 'number' && typeof b === 'number') ? Math.abs(a - b) <= EPS : (a === b);
const sj = (o) => JSON.stringify(Object.entries(o || {}).sort((a, b) => a[0] < b[0] ? -1 : 1));
const f = (x, n) => { if (x == null) return '-'; if (typeof x !== 'number') return String(x); const k = n == null ? 2 : n; return String(Math.round(x * 10 ** k) / 10 ** k); };
const tbl = (h, rows) => '| ' + h.join(' | ') + ' |\n|' + h.map(() => '---').join('|') + '|\n' + rows.map((r) => '| ' + r.map((x) => String(x == null ? '' : x).replace(/\|/g, '\\|')).join(' | ') + ' |').join('\n') + '\n';
const jdict = (o) => Object.entries(o || {}).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([k, n]) => k + n).join(' ');
const S = {};   // 요약

// ---- 땅 · 날 0 ----
const landDiff = (v) => { const a = O.land[v], b = W.land[v], o = []; for (const k of Object.keys(a)) { if (k === 'nb') { if (JSON.stringify(a.nb) !== JSON.stringify(b.nb)) o.push('nb'); } else if (!eq(a[k], b[k])) o.push(k + ' ' + f(a[k]) + '→' + f(b[k])); } return o; };
const day0Diff = (v) => {
  const a = O.day0[v], b = W.day0[v], o = [], det = {};
  if (a.pop !== b.pop) { o.push('d0사람'); det['d0사람'] = [a.pop, b.pop]; }
  if (sj(a.jobs) !== sj(b.jobs)) { o.push('d0직업'); det['d0직업'] = [a.jobs, b.jobs]; }
  const ks = new Set([...Object.keys(a.storage), ...Object.keys(b.storage)]), dk = [];
  for (const k of ks) if (!eq(a.storage[k] || 0, b.storage[k] || 0)) dk.push([k, a.storage[k] || 0, b.storage[k] || 0]);
  if (dk.length) { o.push('d0곳간'); det['d0곳간'] = dk; }
  return { cols: o, det };
};

// ---- 날마다 칸 비교 ----
const pxAt = (R, v, d) => { let b = null; for (const [dd, p] of R.px[v]) { if (dd <= d) b = p; else break; } return b; };
const pxDiff = (a, b) => {
  if (!a && !b) return null;
  if (!a || !b) return { kind: '갱신날 다름', keys: [] };
  if (a[0] !== b[0]) return { kind: '캐시날 ' + a[0] + '↔' + b[0], keys: [] };
  const ks = new Set([...Object.keys(a[1]), ...Object.keys(b[1])]), dk = [];
  for (const k of ks) if (!eq(a[1][k], b[1][k])) dk.push([k, a[1][k], b[1][k]]);
  return dk.length ? { kind: '값 다름', keys: dk } : null;
};
const evDiff = (A, B, v, d) => JSON.stringify((A[v][d] || [])) !== JSON.stringify((B[v][d] || []));
const diffAt = (v, d) => {   // → { cols: [], det: {} }
  const cols = [], det = {};
  const a = O.cur[d][v], b = W.cur[d][v];
  for (let i = 0; i < a.length; i++) if (!eq(a[i], b[i])) { cols.push(CN[i]); det[CN[i]] = [a[i], b[i]]; }
  const ta = O.tj[d][v], tb = W.tj[d][v];
  if (sj(ta[0]) !== sj(tb[0])) { cols.push('직업칸'); det['직업칸'] = [ta[0], tb[0]]; }
  if (!eq(ta[1], tb[1])) { cols.push('행복'); det['행복'] = [ta[1], tb[1]]; }
  const pd = pxDiff(ta[2], tb[2]); if (pd) { cols.push('값표'); det['값표'] = pd; }
  if (evDiff(O.trV, W.trV, v, d)) cols.push('교역');
  if (evDiff(O.mvV, W.mvV, v, d)) cols.push('이주');
  if (evDiff(O.jcV, W.jcV, v, d)) cols.push('직업바꿈');
  return { cols, det };
};
const first = [], landCh = [], firstNP = [];   // firstNP = 값표 뺀(실물) 첫 갈림
for (let v = 0; v < N; v++) {
  const ld = landDiff(v), d0 = day0Diff(v);
  landCh[v] = { land: ld, d0: d0.cols, d0det: d0.det, root: ld.length > 0 || d0.cols.length > 0 };
  if (d0.cols.length) { first[v] = { day: 0, cols: d0.cols, det: d0.det }; firstNP[v] = first[v]; continue; }
  first[v] = { day: null, cols: [], det: {} }; firstNP[v] = { day: null, cols: [], det: {} };
  for (let d = 1; d <= ND; d++) {
    const r = diffAt(v, d); if (!r.cols.length) continue;
    if (first[v].day == null) first[v] = { day: d, cols: r.cols, det: r.det };
    const np = r.cols.filter((c) => c !== '값표');
    if (np.length) { firstNP[v] = { day: d, cols: np, det: r.det }; break; }
  }
}
const D = (v) => first[v].day == null ? Infinity : first[v].day;
const DN = (v) => firstNP[v].day == null ? Infinity : firstNP[v].day;
// 값표에서 silver · gold 만 처음 갈리는 날(세계 공통 값 의심)
const pxFirst = (keys) => { const r = []; for (let v = 0; v < N; v++) { let x = null; for (let d = 1; d <= ND && x == null; d++) { const a = O.tj[d][v][2], b = W.tj[d][v][2]; if (a && b && a[0] === b[0]) for (const k of keys) if (!eq(a[1][k], b[1][k])) { x = d; break; } } r[v] = x; } return r; };
const silverFirst = pxFirst(['silver', 'gold']);

// ---- 접촉(교역 · 이주해 온 사람) 합집합 ----
const contacts = Array.from({ length: N }, () => new Map());
const addC = (v, d, u, desc, run) => { const k = d + '|' + u + '|' + desc; const m = contacts[v]; if (m.has(k)) m.get(k).run = 'both'; else m.set(k, { d, u, desc, run }); };
for (const [R, tag] of [[O, '옛'], [W, '새']]) {
  for (const [d, r] of R.t.trades) {
    const a = vi.get(r.from), b = vi.get(r.to); if (a == null || b == null || a === b) continue;
    const s = r.sent || {}, bo = r.bought || {};
    const ds = (r.note ? ' [' + r.note + ']' : '');
    addC(a, d, b, '교역 ' + names[a] + '→' + names[b] + ' ' + s.res + ' ' + f(s.amt) + ' (되받음 ' + (bo.res || '-') + ' ' + f(bo.amt) + ')' + ds, tag);
    addC(b, d, a, '교역 ' + names[a] + '→' + names[b] + ' ' + s.res + ' ' + f(s.amt) + ' (되보냄 ' + (bo.res || '-') + ' ' + f(bo.amt) + ')' + ds, tag);
  }
  for (const m of R.t.moves) { if (m[2] != null && m[3] != null && vi.has(m[2]) && vi.has(m[3])) addC(vi.get(m[3]), m[0], vi.get(m[2]), '이주 ' + m[1] + ' ' + m[2] + '→' + m[3], tag); }
}
const contactsOf = (v) => [...contacts[v].values()].sort((x, y) => x.d - y.d);
const preContacts = (v, DF) => { DF = DF || D; return contactsOf(v).filter((c) => c.d <= DF(v) && DF(c.u) <= c.d); };   // 이미 갈린(같은 날 포함) 마을과의 접촉
const chainOf = (v, DF) => {
  DF = DF || D;
  const out = [], seen = new Set([v]); let cur = v;
  for (;;) {
    if (landCh[cur].root) { out.push({ v: cur, root: true }); break; }
    const cs = preContacts(cur, DF).filter((c) => !seen.has(c.u));
    if (!cs.length) { out.push({ v: cur, none: true }); break; }
    cs.sort((x, y) => x.d - y.d || (DF(x.u) < x.d ? 0 : 1) - (DF(y.u) < y.d ? 0 : 1) || DF(x.u) - DF(y.u));
    const c = cs[0]; out.push({ v: cur, via: c }); seen.add(c.u); cur = c.u;
  }
  return out;
};
const chainStr = (ch, DF) => ch.map((s) => names[s.v] + '(갈림 ' + (DF || D)(s.v) + (s.root ? ', 땅' : '') + ')' + (s.via ? ' ←[날 ' + s.via.d + ((DF || D)(s.via.u) === s.via.d ? ' 같은날' : '') + ' ' + s.via.desc + ']← ' : '') + (s.none ? ' ←[앞선 접촉 없음]' : '')).join('');

// ---- 사건 줄 ----
const evLines = (R, v, d, only) => {
  const o = [], ok = (s) => !only || only.has(s);
  for (const s of (R.trV[v][d] || [])) { if (!ok(s)) continue; const x = JSON.parse(s); o.push('교역 ' + x.f + '→' + x.t + ' ' + (x.s ? x.s.res + ' ' + f(x.s.amt) + ' p(' + f(x.s.pAtFrom, 3) + '/' + f(x.s.pAtTo, 3) + ')' : '-') + ' 되받음 ' + (x.b ? x.b.res + ' ' + f(x.b.amt) : '-') + (x.n ? ' [' + x.n + ']' : '') + (x.ra ? ' 약탈' : '') + (x.ab ? ' 포기' : '')); }
  for (const s of (R.mvV[v][d] || [])) { if (!ok(s)) continue; const m = JSON.parse(s); o.push('이주 ' + m[1] + ' ' + (m[2] || '(남)') + '→' + (m[3] || '(사라짐)') + (m[4] != null ? ' 빈 ' + m[4] + '날' : '')); }
  for (const s of (R.jcV[v][d] || [])) { if (!ok(s)) continue; const j = JSON.parse(s); o.push('직업바꿈 ' + j[2] + ' ' + j[3] + '→' + j[4]); }
  return o;
};
const detStr = (det) => Object.entries(det).map(([k, x]) => {
  if (k === '값표') return '값표 ' + x.kind + (x.keys.length ? ': ' + x.keys.slice(0, 14).map(([a, p, q]) => a + ' ' + f(p, 3) + '↔' + f(q, 3)).join(', ') + (x.keys.length > 14 ? ' …(' + x.keys.length + '칸)' : '') : '');
  if (k === '직업칸') return '직업칸 {' + jdict(x[0]) + '} ↔ {' + jdict(x[1]) + '}';
  if (k === 'd0곳간') return 'd0곳간 ' + x.map(([a, p, q]) => a + ' ' + f(p, 3) + '↔' + f(q, 3)).join(', ');
  if (k === 'd0직업') return 'd0직업 (직업 id 표 다름)';
  return k + ' ' + f(x[0], 3) + '↔' + f(x[1], 3);
}).join(' · ');

// ========== 표-갈림.md ==========
{
  const order = [...Array(N).keys()].sort((a, b) => D(a) - D(b) || a - b);
  const cstrOf = (v, DF) => { const pc = preContacts(v, DF); return pc.slice(0, 3).map((c) => '날 ' + c.d + ' ' + names[c.u] + (DF(c.u) === c.d ? '(같은날)' : '(갈림 ' + DF(c.u) + ')') + ' ' + c.desc).join('; ') + (pc.length > 3 ? ' …+' + (pc.length - 3) : ''); };
  const rows = order.map((v) => {
    const fi = first[v], lc = landCh[v], np = firstNP[v];
    return [names[v], fi.day == null ? '안 갈림' : fi.day, fi.cols.slice(0, 5).join(','), np.day == null ? '-' : np.day + ': ' + np.cols.slice(0, 4).join(','), (lc.land.length ? '땅:' + lc.land.map((x) => x.split(' ')[0]).join(',') : '') + (lc.d0.length ? ' 날0:' + lc.d0.join(',') : ''), cstrOf(v, D)];
  });
  const cnt = {}, cntNP = {};
  for (const d of [0, 1, 3, 7, 15, 30, 60, 100, 400]) { cnt[d] = [...Array(N).keys()].filter((v) => D(v) <= d).length; cntNP[d] = [...Array(N).keys()].filter((v) => DN(v) <= d).length; }
  S.spread = cnt; S.spreadNoPrice = cntNP;
  S.land = { names_land: landCh.map((x, i) => x.land.length ? names[i] : null).filter(Boolean), names_d0: landCh.map((x, i) => x.d0.length ? names[i] : null).filter(Boolean) };
  S.land.d0NotLand = landCh.map((x, i) => x.d0.length && !x.land.length ? names[i] : null).filter(Boolean);
  S.land.landNotD0 = landCh.map((x, i) => x.land.length && !x.d0.length ? names[i] : null).filter(Boolean);
  S.land.rootCount = landCh.filter((x) => x.root).length;
  S.firstDiff = Object.fromEntries(names.map((n, i) => [n, { day: first[i].day, cols: first[i].cols, dayNoPrice: firstNP[i].day, colsNoPrice: firstNP[i].cols, silverGoldPriceDay: silverFirst[i] }]));
  const sv = silverFirst.filter((x) => x != null);
  const onlySilver = [...Array(N).keys()].filter((v) => first[v].cols.length === 1 && first[v].cols[0] === '값표').length;
  S.silver = { villagesWithSilverGoldDiff: sv.length, minDay: sv.length ? Math.min(...sv) : null, medianDay: sv.length ? sv.slice().sort((a, b) => a - b)[sv.length >> 1] : null, firstDiffIsPriceOnly: onlySilver };
  let md = '# T1574 표 — 첫 갈림 (옛 지도 ↔ 새 주석 지도 · 시드 1020 · 400날)\n\n';
  md += '같은 코드 · 같은 시드 · 지도만 다름. 마을마다 **두 판이 처음 달라지는 날**(날 0 스냅숏 → 날 1.. 의 curve 칸 21 · 직업 칸 · 행복 · 값표(같은 캐시 날끼리) · 교역/이주/직업바꿈 사건). 수는 1e-9 로 같다/다르다를 가른다.\n';
  md += '값표는 세계 공통 값(silver · gold)이 먼저 갈려 접촉 없이 갈리는 마을이 많다 → **값표 뺀 첫 갈림(실물)** 을 따로 센다.\n\n';
  md += '- 갈림 마을 수(누적, 값표 포함): ' + Object.entries(cnt).map(([d, n]) => '날 ' + d + ' ' + n).join(' · ') + ' (총 ' + N + ')\n';
  md += '- 갈림 마을 수(누적, 값표 뺌): ' + Object.entries(cntNP).map(([d, n]) => '날 ' + d + ' ' + n).join(' · ') + '\n';
  md += '- 값표 silver · gold 가 처음 갈리는 날: 가장 이른 ' + S.silver.minDay + ' · 가운데 ' + S.silver.medianDay + ' · 그 값이 갈린 마을 ' + sv.length + ' · 첫 갈림이 값표뿐인 마을 ' + onlySilver + '\n';
  md += '- 땅이 다른 마을(curve.land) ' + S.land.names_land.length + ': ' + S.land.names_land.join(' ') + '\n';
  md += '- 날 0 스냅숏(사람 · 직업 · 곳간 칸)이 다른 마을 ' + S.land.names_d0.length + ': ' + (S.land.names_d0.join(' ') || '없음') + ' (땅은 다른데 날 0 이 같은 마을: ' + (S.land.landNotD0.join(' ') || '없음') + ')\n';
  md += '- "옮긴 것" 칸 = 그 마을의 첫 갈림 날 또는 그 전에 이미 갈린 마을(U 의 갈림 날 ≤ 접촉 날)과 맺은 접촉(교역 · 이주해 온 사람의 출발 마을). 앞 셋만, 두 판 합집합.\n\n';
  md += tbl(['마을', '첫 갈림 날', '다른 칸(앞 5)', '값표 뺀 첫 갈림(날: 칸)', '땅', '옮긴 것(접촉)'], rows) + '\n';
  S.focus = {};
  const onlyOf = (A, B, v, d) => {
    const g = (R) => new Set([...(R.trV[v][d] || []), ...(R.mvV[v][d] || []), ...(R.jcV[v][d] || [])]);
    const a = g(A), b = g(B); return [new Set([...a].filter((x) => !b.has(x))), new Set([...b].filter((x) => !a.has(x)))];
  };
  for (const nm of FOCUS) {
    const v = vi.get(nm), fi = first[v], np = firstNP[v], d = fi.day;
    md += '## ' + nm + '\n\n';
    if (d == null) { md += '두 판이 400날 동안 같다.\n\n'; continue; }
    S.focus[nm] = {};
    for (const [lab, F, DF] of [['전체(값표 포함)', fi, D], ['값표 뺀(실물)', np, DN]]) {
      const dd = F.day; if (dd == null) { md += '### ' + lab + ': 안 갈림\n\n'; continue; }
      md += '### ' + lab + ' — 첫 갈림 날 **' + dd + '**\n\n';
      md += '- 다른 칸 ' + F.cols.length + ': ' + F.cols.join(', ') + '\n';
      md += '- 그날 칸 값(옛 ↔ 새): ' + (detStr(F.det) || '(수 칸은 같고 사건 줄만 다름)') + '\n';
      const [oo, nn] = onlyOf(O, W, v, dd);
      md += '- 그날 사건 차이 — 옛에만: ' + (evLines(O, v, dd, oo).join(' / ') || '없음') + ' ‖ 새에만: ' + (evLines(W, v, dd, nn).join(' / ') || '없음') + '\n';
      for (let x = Math.max(1, dd - 3); x <= Math.min(ND, dd); x++) md += '- 날 ' + x + ' 사건 — 옛: ' + (evLines(O, v, x).join(' / ') || '없음') + ' ‖ 새: ' + (evLines(W, v, x).join(' / ') || '없음') + '\n';
      const ch = chainOf(v, DF);
      md += '- 거슬러 이은 사슬(가장 이른 접촉을 따라 땅 바뀐 마을까지): ' + chainStr(ch, DF) + '\n';
      const pc = preContacts(v, DF);
      md += '- 갈림 날까지 이미 갈린 마을과의 접촉 전체(' + pc.length + '): ' + pc.slice(0, 12).map((c) => '날 ' + c.d + ' ' + names[c.u] + '(갈림 ' + DF(c.u) + ') ' + c.desc).join('; ') + '\n\n';
      S.focus[nm][lab] = { day: dd, cols: F.cols, vals: Object.fromEntries(Object.entries(F.det).map(([k, x]) => [k, k === '값표' ? { kind: x.kind, keys: x.keys.slice(0, 20) } : x])), onlyOld: evLines(O, v, dd, oo), onlyNew: evLines(W, v, dd, nn), chain: ch.map((q) => ({ v: names[q.v], firstDiff: DF(q.v), root: !!q.root, none: !!q.none, via: q.via ? { day: q.via.d, u: names[q.via.u], desc: q.via.desc, run: q.via.run } : null })) };
    }
  }
  fs.writeFileSync(path.join(OUT, '표-갈림.md'), md);
}

// ---- 사람 흐름 복원(옮김 · 남 · 사라짐) ----
const replay = (R) => {
  const loc = new Map(), job = new Map(), mem = names.map(() => new Set());
  R.day0.forEach((s, v) => { for (const [id, j] of Object.entries(s.jobs)) { loc.set(id, v); job.set(id, j); mem[v].add(id); } });
  const mvD = [], jcD = [];
  for (const m of R.t.moves) (mvD[m[0]] || (mvD[m[0]] = [])).push(m);
  for (const j of R.t.jobChanges) (jcD[j[0]] || (jcD[j[0]] = [])).push(j);
  const ev = [];   // { d, id, from, to, kind: 'arr'|'born', job, how }
  let unresolved = 0, inconsistent = 0;
  for (let d = 1; d <= ND; d++) {
    const today = [];
    for (const m of (mvD[d] || [])) {
      const id = m[1], fr = m[2] == null ? null : vi.get(m[2]), to = m[3] == null ? null : vi.get(m[3]);
      if (loc.has(id) && loc.get(id) != null) mem[loc.get(id)].delete(id);
      if (to == null) { loc.set(id, null); continue; }
      loc.set(id, to); mem[to].add(id);
      if (fr == null) { job.set(id, null); today.push({ d, id, from: null, to, kind: 'born', carried: null }); }
      else today.push({ d, id, from: fr, to, kind: 'arr', carried: job.get(id) || null });
    }
    for (const j of (jcD[d] || [])) job.set(j[2], j[4]);
    const cnt = (R.tj[d] || []);
    for (let v = 0; v < N; v++) {
      const want = cnt[v] ? cnt[v][0] : null; if (!want) continue;
      const solve = () => {
        const have = {}, U = [];
        for (const id of mem[v]) { const j = job.get(id); if (j == null) U.push(id); else have[j] = (have[j] || 0) + 1; }
        const res = {}; let tot = 0, neg = false;
        for (const k of new Set([...Object.keys(want), ...Object.keys(have)])) { const r = (want[k] || 0) - (have[k] || 0); if (r < 0) neg = true; if (r > 0) { res[k] = r; tot += r; } }
        return { U, res, tot, neg };
      };
      let s = solve();
      if (s.neg) { for (const e of today) if (e.to === v && e.kind === 'arr') job.set(e.id, null); s = solve(); }
      if (s.neg) { inconsistent++; continue; }
      if (s.U.length && s.tot === s.U.length && Object.keys(s.res).length === 1) { const k = Object.keys(s.res)[0]; for (const id of s.U) job.set(id, k); }
      else if (s.U.length) unresolved++;
    }
    for (const e of today) { const j = job.get(e.id) || null; e.job = j; e.how = j == null ? '미상' : (e.carried === j ? '출발마을' : '잔차'); ev.push(e); }
  }
  // 직업 바꿈 사후: 첫 직업바꿈의 옛 직업으로 미상 메움
  const firstJc = new Map();
  for (const j of R.t.jobChanges) { const k = j[2] + '|' + j[1]; if (!firstJc.has(k)) firstJc.set(k, []); firstJc.get(k).push(j); }
  for (const e of ev) if (e.job == null) { const arr = firstJc.get(e.id + '|' + names[e.to]) || []; const x = arr.find((j) => j[0] > e.d); if (x) { e.job = x[3]; e.how = '첫바꿈'; } }
  // 사라진 id 다시 나타났나
  const later = (id, d) => R.t.moves.some((m) => m[1] === id && m[0] > d) || R.t.jobChanges.some((j) => j[2] === id && j[0] > d);
  return { ev, unresolved, inconsistent, later };
};
const RO = replay(O), RW = replay(W);
S.replay = { old: { unresolvedVD: RO.unresolved, inconsistentVD: RO.inconsistent }, new: { unresolvedVD: RW.unresolved, inconsistentVD: RW.inconsistent } };

const flowsOf = (R, v, a, b) => {   // 구간 [a,b] 사람 흐름
  const nm = names[v], o = { born: [], arr: {}, leave: {}, gone: [], goneNever: 0 };
  for (const m of R.t.moves) {
    const d = m[0]; if (d < a || d > b) continue;
    if (d === 1 && (m[2] == null || m[3] == null)) continue;   // 날 1 = 날 0 스냅숏 id 가 전부 새 id 로 바뀌는 날(재부여) — 남·사라짐이 아니다
    if (m[2] == null && m[3] === nm) o.born.push(m[1]);
    else if (m[3] === nm && m[2] != null) o.arr[m[2]] = (o.arr[m[2]] || 0) + 1;
    else if (m[2] === nm && m[3] != null) o.leave[m[3]] = (o.leave[m[3]] || 0) + 1;
    else if (m[2] === nm && m[3] == null) { o.gone.push([m[1], d]); }
  }
  return o;
};
const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, x]) => k + ' ' + x).join(', ') || '-';
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
const popAt = (R, v, d) => d === 0 ? R.day0[v].pop : R.cur[d][v][0];

// ========== 표-사람.md ==========
{
  let md = '# T1574 표 — 사람 흐름 (옛 ↔ 새)\n\n';
  md += '※ 날 1 에는 날 0 스냅숏의 id 가 전부 새 id 로 바뀐다(옛 id 사라짐 416 · 새 id 남 408 — 재부여) → 날 1 의 남 · 사라짐은 세지 않는다.\n\n';
  md += '구간별로 남(새 id) · 옮겨 옴(출발 마을 큰 셋) · 떠남(간 마을 큰 셋) · 사라짐(죽음 — 그 뒤 다시 안 나타난 id 수 / 전체) · 끝 사람. 형식 "옛 ↔ 새". 사라짐은 관찰기 `moves` 의 [날,id,마을,null] 전체이고(떠남으로 센 사람도 먼저 사라졌다가 다른 마을에 다시 나타난 것이라 여기 든다), "안 돌아옴" = 그 id 가 그 뒤 어떤 이주 · 직업바꿈 기록에도 없음(= 죽음으로 본다). 전체 − 안 돌아옴 = 떠남(재출현).\n\n';
  S.people = {};
  for (const nm of FOCUS3) {
    const v = vi.get(nm); S.people[nm] = {};
    md += '## ' + nm + '\n\n';
    const rows = [];
    IVS.forEach(([a, b], i) => {
      const fo = flowsOf(O, v, a, b), fw = flowsOf(W, v, a, b);
      const gv = (fl, R) => { const never = fl.gone.filter(([id, d]) => !R.later(id, d)).length; return never + '/' + fl.gone.length; };
      rows.push([ivName(i), fo.born.length + ' ↔ ' + fw.born.length + (fw.born.length ? ' (새: ' + fw.born.slice(0, 4).join(',') + (fw.born.length > 4 ? '…' : '') + ')' : ''),
        sum(fo.arr) + ' ↔ ' + sum(fw.arr) + ' | 옛 ' + top(fo.arr, 3) + ' | 새 ' + top(fw.arr, 3),
        sum(fo.leave) + ' ↔ ' + sum(fw.leave) + ' | 옛 ' + top(fo.leave, 3) + ' | 새 ' + top(fw.leave, 3),
        gv(fo, RO) + ' ↔ ' + gv(fw, RW), popAt(O, v, b) + ' ↔ ' + popAt(W, v, b)]);
      S.people[nm][ivName(i)] = { born: [fo.born.length, fw.born.length], arrived: [sum(fo.arr), sum(fw.arr)], arrTop: [top(fo.arr, 3), top(fw.arr, 3)], left: [sum(fo.leave), sum(fw.leave)], leaveTop: [top(fo.leave, 3), top(fw.leave, 3)], gone: [fo.gone.length, fw.gone.length], goneNever: [fo.gone.filter(([id, d]) => !RO.later(id, d)).length, fw.gone.filter(([id, d]) => !RW.later(id, d)).length], endPop: [popAt(O, v, b), popAt(W, v, b)] };
    });
    md += '날 0 사람: ' + popAt(O, v, 0) + ' ↔ ' + popAt(W, v, 0) + '\n\n';
    md += tbl(['구간', '남(새 id)', '옮겨 옴(출발 큰 셋)', '떠남(간 큰 셋)', '사라짐(안 돌아옴/전체)', '끝 사람'], rows) + '\n';
    // 가장 많이 보낸 마을 다섯(새 판 전체)
    const all = flowsOf(W, v, 1, ND), allO = flowsOf(O, v, 1, ND);
    const t5 = Object.entries(all.arr).sort((a, b) => b[1] - a[1]).slice(0, 5);
    S.people[nm].topSenders = t5.map(([k, n]) => ({ from: k, new: n, old: allO.arr[k] || 0 }));
    md += '옮겨 온 사람을 가장 많이 보낸 마을 다섯(새 판 · 전체): ' + t5.map(([k, n]) => k + ' ' + n + '(옛 ' + (allO.arr[k] || 0) + ')').join(', ') + '\n\n';
    if (t5.length) {
      const rr = [];
      for (const [k] of t5) {
        const s = vi.get(k);
        rr.push([k, '사람', ...DAYS_P.map((d) => popAt(O, s, d) + ' ↔ ' + popAt(W, s, d))]);
        rr.push([k, '행복', ...DAYS_P.map((d) => d === 0 ? '-' : f(O.tj[d][s][1], 3) + ' ↔ ' + f(W.tj[d][s][1], 3))]);
        rr.push([k, '먹을 것', ...DAYS_P.map((d) => d === 0 ? f(O.day0[s].storage.food || 0, 1) + ' ↔ ' + f(W.day0[s].storage.food || 0, 1) : f(O.cur[d][s][1], 1) + ' ↔ ' + f(W.cur[d][s][1], 1))]);
      }
      md += '출발 마을 곡선(옛 ↔ 새 · 날 0 먹을 것은 곳간 food 칸만):\n\n' + tbl(['출발 마을', '칸', ...DAYS_P.map((d) => '날 ' + d)], rr) + '\n';
    }
  }
  fs.writeFileSync(path.join(OUT, '표-사람.md'), md);
}

// ========== 표-직업.md ==========
{
  let md = '# T1574 표 — 직업 (옛 ↔ 새)\n\n';
  md += '- 날 0 은 스냅숏, 날 30.. 은 날마다 직업 칸 전부(`{직업: 수}`). 직업 바꿈은 관찰기 `jobChanges`(같은 마을에 어제 · 오늘 다 있는 id).\n';
  md += '- **들고 온 직업 · 남의 직업은 관찰기가 안 적었다** → 복원: 날 0 id→직업 · 직업 바꿈 · 옮김(직업 그대로 따라감)으로 추적하다가, 마을 · 날마다 직업 수와 안 맞으면(잔차) 모르는 id 의 직업을 그 잔차에서 정한다(모르는 id 가 하나거나 잔차가 한 직업뿐일 때만). 그래도 모르면 첫 직업바꿈의 옛 직업. 그래도 없으면 미상.\n';
  md += '- 복원 어긋남(마을·날 수): 옛 풀림 못함 ' + RO.unresolved + ' · 모순 ' + RO.inconsistent + ' / 새 ' + RW.unresolved + ' · ' + RW.inconsistent + '\n\n';
  S.jobs = {};
  for (const nm of FOCUS) {
    const v = vi.get(nm); S.jobs[nm] = {};
    md += '## ' + nm + '\n\n### 직업 칸 전부\n\n';
    const jd = (R, d) => d === 0 ? (() => { const c = {}; for (const j of Object.values(R.day0[v].jobs)) c[j] = (c[j] || 0) + 1; return c; })() : R.tj[d][v][0];
    md += tbl(['날', '옛', '새'], DAYS_J.map((d) => [d, jdict(jd(O, d)), jdict(jd(W, d))])) + '\n';
    S.jobs[nm].byDay = Object.fromEntries(DAYS_J.map((d) => [d, { old: jd(O, d), new: jd(W, d) }]));
    // 직업 바꿈
    md += '### 직업 바꿈 구간별 (옛 직업 → 새 직업 · 옛 ↔ 새 판 횟수)\n\n';
    const jcT = (R) => { const t = IVS.map(() => ({})); for (const j of R.t.jobChanges) if (j[1] === nm) { const o = t[ivOf(j[0])]; const k = j[3] + '→' + j[4]; o[k] = (o[k] || 0) + 1; } return t; };
    const a = jcT(O), b = jcT(W);
    IVS.forEach((_, i) => {
      const ks = [...new Set([...Object.keys(a[i]), ...Object.keys(b[i])])].sort((x, y) => Math.max(b[i][y] || 0, a[i][y] || 0) - Math.max(b[i][x] || 0, a[i][x] || 0));
      md += '- 구간 ' + ivName(i) + ' (합 ' + sum(a[i]) + ' ↔ ' + sum(b[i]) + '): ' + (ks.slice(0, 10).map((k) => k + ' ' + (a[i][k] || 0) + '↔' + (b[i][k] || 0)).join(', ') || '없음') + '\n';
    });
    S.jobs[nm].changes = IVS.map((_, i) => ({ iv: ivName(i), old: sum(a[i]), new: sum(b[i]) }));
    // 들고 온 직업 · 남의 직업
    const tally = (R, kind) => { const t = {}; for (const e of R.ev) if (e.kind === kind && names[e.to] === nm && e.d > 1) { const k = e.job || '미상'; t[k] = (t[k] || 0) + 1; } return t; };
    const tallyIv = (R, kind, i) => { const t = {}; for (const e of R.ev) if (e.kind === kind && names[e.to] === nm && e.d > 1 && ivOf(e.d) === i) { const k = e.job || '미상'; t[k] = (t[k] || 0) + 1; } return t; };
    for (const [kind, lab] of [['arr', '옮겨 온 사람이 들고 온 직업(도착 날 끝 직업)'], ['born', '남(새 id)이 처음 보인 날의 직업']]) {
      const ta = tally(RO, kind), tb = tally(RW, kind);
      md += '\n### ' + lab + '\n\n- 전체: 옛 ' + sum(ta) + ' 명 {' + top(ta, 8) + '} ↔ 새 ' + sum(tb) + ' 명 {' + top(tb, 8) + '}\n';
      IVS.forEach((_, i) => { const x = tallyIv(RO, kind, i), y = tallyIv(RW, kind, i); if (sum(x) + sum(y)) md += '- 구간 ' + ivName(i) + ': 옛 ' + sum(x) + ' {' + top(x, 5) + '} ↔ 새 ' + sum(y) + ' {' + top(y, 5) + '}\n'; });
      S.jobs[nm][kind] = { old: ta, new: tb };
      const hw = (R) => { const t = {}; for (const e of R.ev) if (e.kind === kind && names[e.to] === nm && e.d > 1) t[e.how] = (t[e.how] || 0) + 1; return t; };
      md += '- 복원 방법별(옛/새): ' + JSON.stringify(hw(RO)) + ' / ' + JSON.stringify(hw(RW)) + '\n';
    }
    md += '\n';
  }
  fs.writeFileSync(path.join(OUT, '표-직업.md'), md);
}

// ========== 표-곳간.md ==========
{
  let md = '# T1574 표 — 곳간 · 거둔 것 (옛 ↔ 새)\n\n';
  md += '날 0 의 먹을 것은 곳간 `food` 칸만(조리식 뺌). 굶어 죽음 · 떠남은 누계. 날씨 0 없음 · 1 가뭄 · 2 폭풍 · 3 풍요 · 4 안개 / 풍흉 1 풍년 −1 흉년.\n\n';
  S.store = {};
  const g = (R, v, d, i) => R.cur[d][v][i];
  const sumc = (R, v, a, b, i) => { let s = 0; for (let d = a; d <= b; d++) s += R.cur[d][v][i]; return s; };
  for (const nm of FOCUS) {
    const v = vi.get(nm); S.store[nm] = {};
    md += '## ' + nm + '\n\n';
    const pr = (lab, fn) => [lab, ...DAYS_J.map((d) => fn(O, d) + ' ↔ ' + fn(W, d))];
    md += tbl(['칸', ...DAYS_J.map((d) => '날 ' + d)], [
      pr('사람', (R, d) => popAt(R, v, d)),
      pr('먹을 것', (R, d) => d === 0 ? f(R.day0[v].storage.food || 0, 1) : f(g(R, v, d, 1), 1)),
      pr('나무', (R, d) => d === 0 ? f(R.day0[v].storage.wood || 0, 1) : f(g(R, v, d, 2), 1)),
      pr('행복', (R, d) => d === 0 ? '-' : f(R.tj[d][v][1], 3)),
      pr('밭 칸', (R, d) => d === 0 ? '-' : g(R, v, d, 12)),
      pr('굶어 죽음 누계', (R, d) => d === 0 ? 0 : g(R, v, d, 16)),
      pr('떠남 누계', (R, d) => d === 0 ? 0 : g(R, v, d, 18)),
      pr('날씨/풍흉', (R, d) => d === 0 ? '-' : g(R, v, d, 19) + '/' + g(R, v, d, 20)),
    ]) + '\n';
    const hv = (R, a, b) => { const x = sumc(R, v, a, b, 13), y = sumc(R, v, a, b, 14); return { got: x, ate: y, ratio: y ? x / y : null }; };
    const o150 = hv(O, 1, 150), n150 = hv(W, 1, 150), o365 = hv(O, 1, 365), n365 = hv(W, 1, 365);
    md += '- 날 1–150 거둔 ÷ 먹은: 옛 ' + f(o150.got, 1) + ' ÷ ' + f(o150.ate, 1) + ' = **' + f(o150.ratio, 3) + '** ↔ 새 ' + f(n150.got, 1) + ' ÷ ' + f(n150.ate, 1) + ' = **' + f(n150.ratio, 3) + '**\n';
    md += '- 첫 해(1–365) 거둔 − 먹은: 옛 ' + f(o365.got - o365.ate, 1) + ' ↔ 새 ' + f(n365.got - n365.ate, 1) + ' (거둔 ' + f(o365.got, 1) + ' ↔ ' + f(n365.got, 1) + ' · 먹은 ' + f(o365.ate, 1) + ' ↔ ' + f(n365.ate, 1) + ')\n';
    const wk = (R, a, b) => { const c = [0, 0, 0, 0, 0], y = { '1': 0, '-1': 0 }; for (let d = a; d <= b; d++) { c[R.cur[d][v][19]]++; const s = R.cur[d][v][20]; if (s) y[s]++; } return '없음' + c[0] + ' 가뭄' + c[1] + ' 폭풍' + c[2] + ' 풍요' + c[3] + ' 안개' + c[4] + ' 풍년' + y['1'] + ' 흉년' + y['-1']; };
    md += '- 날씨 날수(1–150): 옛 ' + wk(O, 1, 150) + ' ↔ 새 ' + wk(W, 1, 150) + '\n';
    S.store[nm] = { harvest150: { old: o150, new: n150 }, firstYear: { old: o365.got - o365.ate, new: n365.got - n365.ate } };
    // 바닥
    for (const [R, tag] of [[O, '옛'], [W, '새']]) {
      let fl = null; for (let d = 1; d <= ND; d++) if (g(R, v, d, 1) < 1) { fl = d; break; }
      let z = null; for (let d = 1; d <= ND; d++) if (g(R, v, d, 0) === 0) { z = d; break; }
      S.store[nm]['floor' + tag] = fl; S.store[nm]['zero' + tag] = z;
      md += '- ' + tag + ' 판: 곳간 처음 바닥(먹을 것 < 1) 날 **' + (fl == null ? '없음' : fl) + '** · 사람 0 첫 날 ' + (z == null ? '없음' : z) + '\n';
      if (fl != null) {
        const rr = [0, 10, 30, 60, 90, 150, 250].map((k) => fl + k).filter((d) => d <= ND).concat([ND]).filter((x, i, a) => a.indexOf(x) === i).map((d) => [d, f(g(R, v, d, 1), 1), g(R, v, d, 0), g(R, v, d, 16) - g(R, v, fl, 16), g(R, v, d, 18) - g(R, v, fl, 18), g(R, v, d, 17) - g(R, v, fl, 17)]);
        md += '\n  ' + tag + ' 판 바닥 뒤(바닥 날 = 0 기준 증가분):\n\n' + tbl(['날', '먹을 것', '사람', '굶어 죽음 +', '떠남 +', '자연사 +'], rr) + '\n';
        S.store[nm]['after' + tag] = rr;
      }
    }
    md += '\n';
  }
  fs.writeFileSync(path.join(OUT, '표-곳간.md'), md);
}

// ========== 표-교역.md ==========
{
  const agg = (R, V) => {   // key → { amt, wf, wt, n } · key = iv|dir|kind|partner|res
    const m = new Map();
    const add = (iv, dir, kind, p, res, amt, pf, pt) => { const k = iv + '|' + dir + '|' + kind + '|' + p + '|' + res; let o = m.get(k); if (!o) m.set(k, o = { amt: 0, wf: 0, wt: 0, n: 0 }); o.amt += amt; o.wf += amt * (pf || 0); o.wt += amt * (pt || 0); o.n++; };
    for (const [d, r] of R.t.trades) {
      const iv = ivOf(d), s = r.sent || {}, b = r.bought || {};
      if (r.from === V) { add(iv, '보냄', 'sent', r.to, s.res, +s.amt || 0, s.pAtFrom, s.pAtTo); if (b.res) add(iv, '받음', 'bought', r.to, b.res, +b.amt || 0, 0, 0); }
      else if (r.to === V) { add(iv, '받음', 'sent', r.from, s.res, +s.amt || 0, s.pAtFrom, s.pAtTo); if (b.res) add(iv, '보냄', 'bought', r.from, b.res, +b.amt || 0, 0, 0); }
    }
    return m;
  };
  let md = '# T1574 표 — 교역 (옛 ↔ 새)\n\n';
  md += '교역 행(`world.tradeLog`): 보낸 쪽(from)이 `sent`(품목 · 양 · pAtFrom · pAtTo)를 보내고 받는 쪽(to)이 `bought`(품목 · 양)를 되보낸다. 아래 "보냄/받음" = 그 마을 기준. 종류 sent = 행의 sent 칸, bought = 되받은 쪽(값 없음). 값 = 양 가중 평균 pAtFrom/pAtTo.\n\n';
  S.trade = {};
  const keyParts = (k) => k.split('|');
  for (const nm of FOCUS3) {
    const a = agg(O, nm), b = agg(W, nm); S.trade[nm] = {};
    const keys = [...new Set([...a.keys(), ...b.keys()])];
    const get = (m, k) => m.get(k) || { amt: 0, wf: 0, wt: 0, n: 0 };
    md += '## ' + nm + '\n\n### 구간별 합(품목 합 · 행 수 / 양)\n\n';
    const trs = [];
    for (let i = 0; i < IVS.length; i++) for (const dir of ['보냄', '받음']) {
      let ao = 0, an = 0, no = 0, nn = 0;
      for (const k of keys) { const p = keyParts(k); if (+p[0] === i && p[1] === dir && p[2] === 'sent') { ao += get(a, k).amt; an += get(b, k).amt; no += get(a, k).n; nn += get(b, k).n; } }
      trs.push([ivName(i), dir, no + ' ↔ ' + nn, f(ao, 1) + ' ↔ ' + f(an, 1)]);
    }
    md += tbl(['구간', '방향', '행 수(sent)', '양(sent)'], trs) + '\n';
    // 구간별 상대 · 품목
    md += '### 구간 · 방향 · 상대 · 품목별 (구간마다 |Δ양| 큰 8줄)\n\n';
    const rows = [];
    for (let i = 0; i < IVS.length; i++) {
      const ks = keys.filter((k) => +keyParts(k)[0] === i).sort((x, y) => Math.abs(get(b, y).amt - get(a, y).amt) - Math.abs(get(b, x).amt - get(a, x).amt)).slice(0, 8);
      for (const k of ks) { const p = keyParts(k), x = get(a, k), y = get(b, k); rows.push([ivName(i), p[1], p[2] === 'bought' ? '되받은' : '', p[3], p[4], f(x.amt, 1) + ' ↔ ' + f(y.amt, 1), p[2] === 'sent' ? (x.amt ? f(x.wf / x.amt, 3) : '-') + ' ↔ ' + (y.amt ? f(y.wf / y.amt, 3) : '-') : '', p[2] === 'sent' ? (x.amt ? f(x.wt / x.amt, 3) : '-') + ' ↔ ' + (y.amt ? f(y.wt / y.amt, 3) : '-') : '']); }
    }
    md += tbl(['구간', '방향', '종류', '상대', '품목', '양 옛 ↔ 새', 'pAtFrom 옛 ↔ 새', 'pAtTo 옛 ↔ 새'], rows) + '\n';
    // 전체 큰 차이 열 줄
    const tot = new Map();
    for (const k of keys) { const p = keyParts(k), kk = p.slice(1).join('|'); let o = tot.get(kk); if (!o) tot.set(kk, o = { a: { amt: 0, wf: 0, wt: 0 }, b: { amt: 0, wf: 0, wt: 0 } }); for (const [m, t] of [[a, 'a'], [b, 'b']]) { const x = get(m, k); o[t].amt += x.amt; o[t].wf += x.wf; o[t].wt += x.wt; } }
    const big = [...tot.entries()].sort((x, y) => Math.abs(y[1].b.amt - y[1].a.amt) - Math.abs(x[1].b.amt - x[1].a.amt)).slice(0, 10);
    md += '### 큰 차이 열 줄 (전 구간 합 · |Δ양| 순)\n\n' + tbl(['방향', '종류', '상대', '품목', '양 옛', '양 새', 'Δ', 'pAtFrom 옛 ↔ 새', 'pAtTo 옛 ↔ 새'], big.map(([k, o]) => { const p = k.split('|'); return [p[0], p[1], p[2], p[3], f(o.a.amt, 1), f(o.b.amt, 1), f(o.b.amt - o.a.amt, 1), p[1] === 'sent' ? (o.a.amt ? f(o.a.wf / o.a.amt, 3) : '-') + ' ↔ ' + (o.b.amt ? f(o.b.wf / o.b.amt, 3) : '-') : '', p[1] === 'sent' ? (o.a.amt ? f(o.a.wt / o.a.amt, 3) : '-') + ' ↔ ' + (o.b.amt ? f(o.b.wt / o.b.amt, 3) : '-') : '']; })) + '\n';
    S.trade[nm].big = big.map(([k, o]) => ({ key: k, old: o.a.amt, new: o.b.amt }));
  }
  // 전 마을 큰 차이(보낸 쪽 행 기준: from→to · 품목)
  const pair = (R) => { const m = new Map(); for (const [d, r] of R.t.trades) { const s = r.sent || {}; const k = r.from + '→' + r.to + '|' + s.res; m.set(k, (m.get(k) || 0) + (+s.amt || 0)); } return m; };
  const pa = pair(O), pb = pair(W), pk = [...new Set([...pa.keys(), ...pb.keys()])];
  const gp = pk.map((k) => [k, pa.get(k) || 0, pb.get(k) || 0]).sort((x, y) => Math.abs(y[2] - y[1]) - Math.abs(x[2] - x[1])).slice(0, 12);
  md += '## 전 마을 — 보낸 양이 가장 크게 달라진 줄(from→to · 품목 · 전 구간 합)\n\n' + tbl(['from→to', '품목', '옛', '새', 'Δ'], gp.map(([k, x, y]) => { const p = k.split('|'); return [p[0], p[1], f(x, 1), f(y, 1), f(y - x, 1)]; })) + '\n';
  S.trade.global = gp.map(([k, x, y]) => ({ key: k, old: x, new: y }));
  S.trade.rows = { old: O.t.trades.length, new: W.t.trades.length, abandoned: [O.t.trades.filter(([d, r]) => r.abandoned).length, W.t.trades.filter(([d, r]) => r.abandoned).length], raided: [O.t.trades.filter(([d, r]) => r.raided).length, W.t.trades.filter(([d, r]) => r.raided).length] };
  // 값 곡선
  const PK = ['wood', 'food', 'fish', 'meat', 'cooked_food', 'tin', 'copper', 'ore_tin', 'ore_copper', 'bronze_tool', 'weapon', 'armor', 'tool', 'iron_tool'];
  const PD = [1, 30, 60, 90, 120, 150, 200, 250, 300, 400];
  md += '## 값표 곡선 (그 날까지 가장 최근에 적힌 값표 · 괄호 = 캐시 날 · 옛 ↔ 새)\n\n';
  S.price = {};
  for (const nm of FOCUS) {
    const v = vi.get(nm); S.price[nm] = {};
    const rows = PK.map((k) => [k, ...PD.map((d) => { const x = pxAt(O, v, d), y = pxAt(W, v, d); return (x ? f(x[1][k], 3) : '-') + ' ↔ ' + (y ? f(y[1][k], 3) : '-'); })]);
    md += '### ' + nm + '\n\n' + tbl(['품목', ...PD.map((d) => '날 ' + d)], rows) + '\n캐시 날(옛/새): ' + PD.map((d) => { const x = pxAt(O, v, d), y = pxAt(W, v, d); return d + ':' + (x ? x[0] : '-') + '/' + (y ? y[0] : '-'); }).join(' ') + '\n\n';
    for (const k of PK) S.price[nm][k] = Object.fromEntries(PD.map((d) => { const x = pxAt(O, v, d), y = pxAt(W, v, d); return [d, [x ? x[1][k] : null, y ? y[1][k] : null]]; }));
  }
  fs.writeFileSync(path.join(OUT, '표-교역.md'), md);
}

fs.writeFileSync(path.join(OUT, '요약.json'), JSON.stringify(S, null, 1));
console.log('ok', OUT);
