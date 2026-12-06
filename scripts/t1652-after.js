// (@regress 없음 — 표 스크립트 · 제품 무접촉 · T1652 할 일 5) 라이브 판틀 끔 ↔ 켬 한 쌍의 카드 칸을 낸다
// 쓰는 법: node scripts/t1652-after.js <srv 뿌리> <끔 꼬리표> <켬 꼬리표> <시드> <내보낼 JSON> [굶는 마을,…]
//   칸: 세계 떠남 · 닿은 뒤 30날 안 다시 떠남(몫) · 길에서 굶어 죽음(장부 · 로그) · 끝 인구 끔비 · 낳으면서 내보내는 마을-날(몸 장부: 태어난 수 > 0 ∧ 떠난 수 > 0)
//       식의 죽음 · 빈 마을 · 굶는 마을 굶어 죽음 · 하루 1/10 넘게 떠난 마을-날(흉년 아닌 날 · 침상 모자란 날) · 평년에 자라는 마을 넷의 인구 곡선 · 넘침(셈 칸)
'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const [ROOT, OFFT, ONT, SEED, OUTF, ST] = process.argv.slice(2);
const STARVE = (ST || '농촌10,농촌15,농촌20').split(',');
const E = require(path.join(__dirname, '..', 'sim', 'economy-sim.js')), U = E.DAILY_FOOD_CONSUMPTION || 1;
const gz = (f) => JSON.parse(zlib.gunzipSync(fs.readFileSync(f)));
const sum = (a, f) => a.reduce((s, x) => s + (f(x) || 0), 0);
function load(tag) {
  const D = path.join(ROOT, tag), J = gz(path.join(D, 'probe.json.gz')), ci = Object.fromEntries(J.cols.map((c, i) => [c, i]));
  const rows = J.rows.map((r) => { const o = {}; for (const c of J.cols) o[c] = r[ci[c]]; o.name = J.names[o.v]; return o; });
  const rf = path.join(D, 'road.json.gz'), road = fs.existsSync(rf) ? gz(rf) : [];
  const run = JSON.parse(fs.readFileSync(path.join(D, `run-${SEED}.json`), 'utf8'));
  const sf = path.join(D, 'stat.json'), stat = fs.existsSync(sf) ? JSON.parse(fs.readFileSync(sf, 'utf8')) : null;
  let logDead = null, logArr = null;
  for (const lf of [path.join(D, `run-${SEED}.log.gz`), path.join(D, `run-${SEED}.log`)]) {
    if (!fs.existsSync(lf)) continue;
    const t = lf.endsWith('.gz') ? zlib.gunzipSync(fs.readFileSync(lf)).toString('utf8') : fs.readFileSync(lf, 'utf8');
    logDead = (t.match(/길 위 후보 1명이 굶어 죽었다/g) || []).length; logArr = (t.match(/걸어서 닿았다/g) || []).length; break;
  }
  return { rows, road, run, stat, logDead, logArr };
}
function one(L) {
  const { rows, road, run, stat } = L;
  const vill = new Map(); for (const r of rows) { if (!vill.has(r.name)) vill.set(r.name, []); vill.get(r.name).push(r); }
  for (const a of vill.values()) a.sort((x, y) => x.d - y.d);
  let big = 0, bigNF = 0, bigNFbed = 0;
  for (const r of rows) {
    const o = r.out || 0, N = r.N || 0; if (!(N > 1) || !(o > N / 10)) continue;
    big++;
    const H = Math.max(1, r.nd || 1), famine = ((r.fe || 0) / H + Math.max(0, r.prod || 0) + Math.max(0, r.imp || 0)) / (N * U) < 1;
    if (!famine) { bigNF++; const beds = r.mapBeds != null ? r.mapBeds : r.housing; if (beds != null && beds < N) bigNFbed++; }
  }
  const S = rows.filter((r) => STARVE.includes(r.name));
  const t41 = road.filter((r) => r.t1641);
  return {
    out: sum(rows, (r) => r.out), born: sum(rows, (r) => r.born), fdel: sum(rows, (r) => r.fdel), fdd: sum(rows, (r) => r.fdd),
    bornLeave: rows.filter((r) => (r.born || 0) > 0 && (r.out || 0) > 0).length,
    big, bigNF, bigNFbed, starveFdd: sum(S, (r) => r.fdd), starveOut: sum(S, (r) => r.out),
    road: { rows: road.length, n: sum(road, (r) => r.n), arrived: sum(road, (r) => r.arrived), dead: sum(road, (r) => r.dead), t41: { n: sum(t41, (r) => r.n), arrived: sum(t41, (r) => r.arrived), dead: sum(t41, (r) => r.dead) } },
    logDead: L.logDead, logArr: L.logArr, empty: run.empty, firstEmpty: run.firstEmpty, pop: run.eight && run.eight.pop,
    stat, vill,
  };
}
const off = one(load(OFFT)), on = one(load(ONT));
// 평년에 자라는 마을 넷 — 끔 판에서 떠남 0 · 굶어 죽음 0 · 끝 인구 ≥ 16 가운데 끝 인구 큰 넷(T1641 그림과 같은 고름)
const cand = [...off.vill.entries()].filter(([, a]) => sum(a, (r) => r.out) === 0 && sum(a, (r) => r.fdd) === 0 && (a[a.length - 1].pop2 || 0) >= 16).map(([n, a]) => [a[a.length - 1].pop2, n]).sort((a, b) => b[0] - a[0]).slice(0, 4).map((x) => x[1]);
const curve = {};
for (const n of cand) {
  const a = off.vill.get(n) || [], b = on.vill.get(n) || [];
  const at = (arr, d) => { const r = arr.find((x) => x.d >= d); return r ? r.pop2 : null; };
  // 꺾임: 켬 곡선의 50날 창 최대가 그 뒤 끝 값보다 15 % 넘게 높은가(올랐다 내려앉음)
  const ys = b.map((r) => r.pop2), mx = Math.max(...ys), end = ys[ys.length - 1];
  curve[n] = { off: [0, 100, 200, 300, 399].map((d) => at(a, d)), on: [0, 100, 200, 300, 399].map((d) => at(b, d)), onMax: mx, onEnd: end, bend: mx > end * 1.15, onOut: sum(b, (r) => r.out), onBorn: sum(b, (r) => r.born) };
}
const st = on.stat || {};
const strip = (x) => { const o = Object.assign({}, x); delete o.vill; return o; };
const res = { off: strip(off), on: strip(on), curve, pick: cand,
  derived: {
    re30Share: st.arrived ? st.re30 / st.arrived : null, overShare: st.arrived ? st.over / st.arrived : null, overReShare: st.over ? st.overOut / st.over : null, overRe30Share: st.over ? st.overRe30 / st.over : null,
    popRatio: off.pop && on.pop ? on.pop / off.pop : null,
    offStarve: off.fdd + (off.logDead || 0), onRoadDead: on.logDead,
    stop: { re30: st.arrived ? st.re30 / st.arrived > 0.25 : null, road: on.logDead != null ? on.logDead > off.fdd + (off.logDead || 0) : null },
  } };
fs.writeFileSync(OUTF, JSON.stringify(res, null, 1));
console.log(JSON.stringify({ off: { out: off.out, fdd: off.fdd, fdel: off.fdel, pop: off.pop, empty: off.empty, bl: off.bornLeave, big: [off.big, off.bigNF, off.bigNFbed], starve: off.starveFdd, logDead: off.logDead },
  on: { out: on.out, fdd: on.fdd, fdel: on.fdel, pop: on.pop, empty: on.empty, bl: on.bornLeave, big: [on.big, on.bigNF, on.bigNFbed], starve: on.starveFdd, logDead: on.logDead, road: on.road.t41 }, stat: st, derived: res.derived }));
