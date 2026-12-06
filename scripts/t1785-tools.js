// (@regress 없음 — 표 스크립트 · 제품 무접촉 · T1785 덧붙임 · 새 판 0) T1781 판 원자료(job81 · farm78 · run 로그)에서 굶는 마을이 남의 캐러밴에 석기를 내준 100 마을-밤의 값
// 쓰는 법: node scripts/t1785-tools.js <T1781 판 폴더> <T1781 계측 폴더(tables.json)> <내보낼 폴더>
//   석기 한 개에 드는 돌 = 석공 줄(economy-sim.js 6191 `_stCost = 0.2 × taper` · 6219 `tAmt = 0.4 × 솜씨 × taper`) → 0.5 ÷ 솜씨 배수 ≤ 0.5(T419 끔 판틀).
//   돌 값 = 그 밤 장부 줄의 `sent.pAtTo`(받은 쪽 = 이 마을 값 · 돌을 받은 밤만). 석기 값 = job81 그날 저녁 값표 `tool`.
//   받은 돌의 열흘(그 밤 ~ +10날): 석기로 = 석공-날 × 0.2(위 줄의 위 끝 · taper 1) · 되실려 나감 = 로그의 `출발: 이 마을→ stone×` + `귀환 출발: 이 마을→ stone×`(남이 사 감) · 쌓임 = 나머지(어림).
'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const [DIR, T81, OUTD] = process.argv.slice(2);
const gz = (f) => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(DIR, f))));
const J = gz('job81.json.gz');
const fm = new Map(); for (const r of gz('farm78.json.gz').rows) fm.set(r.v + '|' + r.d, r);
const row = new Map(); for (const r of J.rows) row.set(r.v + '|' + r.d, r);
const nights = JSON.parse(fs.readFileSync(path.join(T81, 'tables.json'), 'utf8')).nights;
const TL = J.tl.map((t) => { try { return JSON.parse(t.s); } catch (e) { return null; } }).filter(Boolean);
const R2 = (x) => x == null || !isFinite(x) ? null : Math.round(x * 100) / 100;
// 로그의 돌 실어 냄
const log = zlib.gunzipSync(fs.readFileSync(path.join(DIR, 'run-1020.log.gz'))).toString().split('\n');
const stoneOut = [];
for (const l of log) {
  let m = /🐂 캐러밴#\d+ 출발: (\S+)→(\S+) stone×([\d.]+).*econ d(\d+)→/.exec(l);
  if (m) { stoneOut.push({ v: m[1], to: m[2], q: +m[3], d: +m[4], how: 'own' }); continue; }
  m = /🐂 캐러밴#\d+ 귀환 출발: (\S+)→(\S+) stone×([\d.]+) — econ d(\d+)/.exec(l);
  if (m) stoneOut.push({ v: m[1], to: m[2], q: +m[3], d: +m[4] - 1, how: 'bought' });
}
const out = [], L = [], used = new Set();
let cheap = 0, stoneN = 0;
const tot = { got: 0, tools: 0, out: 0, rest: 0 };
for (const n of nights) {
  const rs = TL.filter((r) => !used.has(r) && (r.day === n.d || r.day === n.d + 1) && r.to === n.v && r.bought && /tool/.test(r.bought.res)); for (const r of rs) used.add(r);   // 이웃한 밤이 같은 장부 줄을 두 번 안 센다
  const r0 = row.get(n.v + '|' + n.d), a1 = fm.get(n.v + '|' + (n.d + 1));
  const ptool = r0 && r0.p ? r0.p.tool : null;
  const N = r0 ? r0.N : null, deps = r0 ? r0.deps : null;
  const stone = rs.filter((r) => r.sent && r.sent.res === 'stone');
  const gotStone = stone.reduce((s, r) => s + r.sent.amt, 0);
  const pStone = stone.length ? stone[0].sent.pAtTo : null;
  const toolsSold = rs.reduce((s, r) => s + r.bought.amt, 0);
  let isCheap = null;
  if (pStone != null && ptool != null) { stoneN++; isCheap = ptool < pStone * 0.5; if (isCheap) cheap++; }
  // 열흘
  let masonDays = 0; for (let d = n.d + 1; d <= n.d + 10; d++) { const r = row.get(n.v + '|' + d); if (r) masonDays += (r.c.mason || 0); }
  const sOut = stoneOut.filter((s) => s.v === n.v && s.d >= n.d && s.d <= n.d + 10);
  const outQ = sOut.reduce((s, x) => s + x.q, 0);
  const toTools = Math.min(gotStone, masonDays * 0.2);
  const shipped = Math.min(Math.max(0, gotStone - toTools), outQ);
  const rest = Math.max(0, gotStone - toTools - shipped);
  if (gotStone > 0) { tot.got += gotStone; tot.tools += toTools; tot.out += shipped; tot.rest += rest; }
  const o = { v: n.v, d: n.d, feDays: r0 ? R2(r0.fe / Math.max(1, N)) : null, toolsEve: n.t1, toolsMorn: n.t0, perUserBefore: deps ? R2(n.t1 / deps) : null, perUserAfter: deps && a1 ? R2(a1.T0[0] / deps) : null,
    sold: R2(toolsSold), got: rs.map((r) => [r.from, r.sent && r.sent.res, r.sent && r.sent.amt, r.sent && r.sent.pAtTo]), ptool, pStone, stoneCost: pStone != null ? R2(pStone * 0.5) : null, cheap: isCheap,
    stone10: gotStone > 0 ? { got: R2(gotStone), masonDays, toTools: R2(toTools), shipped: R2(shipped), rest: R2(rest), outLines: sOut.map((s) => `${s.d} ${s.how} → ${s.to} ${s.q}`) } : null };
  out.push(o);
}
const starving = out.filter((o) => o.feDays != null && o.feDays < 30).length, empty = out.filter((o) => o.feDays != null && o.feDays < 1).length;
L.push('# T1785 덧붙임 — 남의 캐러밴에 석기를 내준 100 마을-밤(T1781 판 원자료 · 새 판 0)', '',
  `밤 ${out.length} · 그 밤 곳간 30날치 밑 ${starving} · 하루치 밑 ${empty} · 돌을 받은 밤 ${stoneN} · 그 가운데 석기 값 < 돌 값 × 0.5(석기 한 개의 돌) ${cheap}`, '',
  `받은 돌 열흘 행방(돌 받은 밤 합): 받음 ${R2(tot.got)} · 석기로(석공-날 × 0.2 위 끝) ${R2(tot.tools)} · 되실려 나감 ${R2(tot.out)} · 쌓임(나머지 · 어림) ${R2(tot.rest)}`, '',
  '| 마을 | 밤 | 곳간 날 | 석기 저녁 → 아침 | 한 사람 석기 앞 → 뒤 | 내준 석기 | 받은 것(누구 · 품목 · 양 · 이 마을 값) | 석기 값 | 돌 값 × 0.5 | 싸게 팜 | 받은 돌 열흘(석기로 · 되실려 나감 · 쌓임) |', '|---|---|---|---|---|---|---|---|---|---|---|');
for (const o of out) L.push(`| ${o.v} | ${o.d} | ${o.feDays} | ${o.toolsEve} → ${o.toolsMorn} | ${o.perUserBefore} → ${o.perUserAfter} | ${o.sold} | ${o.got.map((g) => g.join(' ')).join(' / ')} | ${o.ptool} | ${o.stoneCost ?? '—'} | ${o.cheap == null ? '—' : o.cheap ? '○' : '✗'} | ${o.stone10 ? `${o.stone10.toTools} · ${o.stone10.shipped} · ${o.stone10.rest}` : '—'} |`);
fs.mkdirSync(OUTD, { recursive: true });
fs.writeFileSync(path.join(OUTD, 'tools.md'), L.join('\n') + '\n');
fs.writeFileSync(path.join(OUTD, 'tools.json'), JSON.stringify({ out, tot, cheap, stoneN, starving, empty }, null, 1));
console.log(L.slice(0, 6).join('\n'));
