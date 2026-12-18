// ana284.js <팔 이름…> — T2284 팔마다 표(같은 닫힌 날 101 ~ 끝): 광산6 · 광산1 · 광산4 따로 + 나머지 48 마을 합
//   고리 성목(날 100 · 끝 · 하루 줄어듦 · 0 된 날 · 셈 바닥 날 = 끝 + 남은 그루 ÷ 마지막 10날 줄어듦) · 땔감 덮음 평균 · 덮음 < 1 날 · 곳간 나무 평균 ·
//   곁일 벤 kg · 곁일 나무 몸-날 · 곁일 걸음(분 · 몸 하나) · 들어온 나무(who · 셋만) · 사람 · 죽음(추위 · 굶어 · 모두) · 빈 마을 · 온 세계 땔감 1 밑 마을-날
//   + 바닥 앞 30날 ↔ 뒤 30날(0 이 된 마을만)
const fs = require('fs'), L = process.env.T2284_L || '/home/user/t2284/';
const V3 = ['광산6', '광산1', '광산4'];
const jl = (f) => { const a = []; if (!fs.existsSync(f)) return a; for (const l of fs.readFileSync(f, 'utf8').split('\n')) { if (!l) continue; try { a.push(JSON.parse(l)); } catch (e) {} } return a; };
function arm(w, dMax) {
  const live = new Map(); for (const r of jl(L + w + '.live.jsonl')) if (r && r.v && r.d != null && !live.has(r.d)) live.set(r.d, r.v);
  const o256 = new Map(); for (const r of jl(L + w + '.o256.jsonl')) if (r.day != null) o256.set(r.day, r.v || {});
  const who = new Map(); for (const r of jl(L + w + '.who.jsonl')) if (r.day != null && !who.has(r.day)) who.set(r.day, r.v);
  const cold = new Map(); for (const r of jl(L + w + '.cold.jsonl')) if (r.d != null && r.v) cold.set(r.d, r.v);
  const t216 = jl(L + w + '.obs216.jsonl').filter((r) => r.day != null);
  let ds = [...live.keys()].sort((a, b) => a - b); if (dMax) ds = ds.filter((d) => d <= dMax);
  const last = ds[ds.length - 1], D = ds.filter((d) => d > 100);
  const names = Object.keys(live.get(100) || {});
  const grp = (nm) => V3.includes(nm) ? nm : '나머지48';
  const G = {};
  const g = (k) => G[k] || (G[k] = { n0: 0, nL: 0, cov: 0, covN: 0, lt1: 0, wood: 0, cutKg: 0, bodyD: 0, walkMs: 0, walks: 0, N0: 0, NL: 0, empty: 0, zero: [], trees: {}, src: {} });
  for (const nm of names) {
    const k = grp(nm), o = g(k), r0 = live.get(100)[nm], rL = live.get(last)[nm] || {};
    o.n0 += (r0.ring && r0.ring.trees) || 0; o.nL += (rL.ring && rL.ring.trees) || 0; o.N0 += r0.N || 0; o.NL += rL.N || 0; if (!rL.N) o.empty++;
    let z = null; for (const d of D) { const x = live.get(d)[nm]; if (!x) continue; o.trees[d] = (o.trees[d] || 0) + ((x.ring && x.ring.trees) || 0);
      if (x.cov != null) { o.cov += x.cov; o.covN++; if (x.cov < 1) o.lt1++; } o.wood += x.wood || 0; o.cutKg += (x.wb && x.wb.kg) || 0;
      if (z == null && x.ring && x.ring.trees === 0) z = d;
      const s = (o256.get(d) || {})[nm]; if (s) { o.bodyD += s.bodies || 0; o.walkMs += s.walkMs || 0; o.walks += s.walk || 0; }
      const h = (who.get(d) || {})[nm]; if (h) for (const f in h) if (f[0] === '+') o.src[f] = (o.src[f] || 0) + h[f][0]; }
    if (z != null) o.zero.push([nm, z]);
  }
  const deaths = (d) => { const v = cold.get(d) || {}; const s = {}; for (const nm in v) { const k = grp(nm); const a = s[k] || (s[k] = [0, 0, 0, 0, 0]); v[nm].forEach((x, i) => a[i] += x); } return s; };
  const cd = [...cold.keys()].sort((a, b) => a - b).filter((d) => d <= last), c0 = deaths(cd[0]), cL = deaths(cd[cd.length - 1]);
  const out = { arm: w, days: [D[0], last], n: D.length, coldFrom: cd[0], rows: {} };
  for (const k of [...V3, '나머지48']) { const o = G[k]; if (!o) continue;
    const tail = D.slice(-11), dn = tail.length > 1 ? (o.trees[tail[0]] - o.trees[tail[tail.length - 1]]) / (tail.length - 1) : null;
    const per = (o.trees[D[0]] != null) ? (o.n0 - o.nL) / D.length : null;
    out.rows[k] = { 성목100: o.n0, 성목끝: o.nL, 하루줄어듦: +(per || 0).toFixed(2), 끝10날줄어듦: dn == null ? null : +dn.toFixed(2),
      셈바닥날: o.nL === 0 ? null : (dn > 0 ? Math.round(last + o.nL / dn) : null), 영된날: o.zero.length ? o.zero : null,
      덮음평균: o.covN ? +(o.cov / o.covN).toFixed(3) : null, 덮음1밑: o.lt1, 곳간나무평균: +(o.wood / Math.max(1, D.length)).toFixed(1), 곁일벤kg: Math.round(o.cutKg),
      곁일몸날: o.bodyD, 걸음분_한번: o.walks ? +(o.walkMs / o.walks / 1000).toFixed(1) : null, 들어온나무: Object.fromEntries(Object.entries(o.src).map(([a, b]) => [a, +b.toFixed(1)])),
      사람100: o.N0, 사람끝: o.NL, 빈마을: o.empty, 죽음늘어남: cL[k] && c0[k] ? { 추위: cL[k][0] - c0[k][0], 굶어: cL[k][1] - c0[k][1], 모두: cL[k][4] - c0[k][4] } : null };
  }
  let lt = 0; for (const d of D) for (const nm in live.get(d)) { const x = live.get(d)[nm]; if (x.cov != null && x.cov < 1) lt++; }
  out.world = { 사람끝: names.reduce((s, nm) => s + ((live.get(last)[nm] || {}).N || 0), 0), 덮음1밑마을날: lt };
  const tr = t216.filter((r) => r.day > 100 && r.day <= last && r.tripMin); out.trip = tr.length ? { 날: tr.length, 다녀옴: tr.reduce((s, r) => s + r.trips, 0), 분가운데_평균: +(tr.reduce((s, r) => s + r.tripMin.med, 0) / tr.length).toFixed(1), 거리m가운데_평균: +(tr.reduce((s, r) => s + r.distM.med, 0) / tr.length).toFixed(1), 거리m최대: Math.max(...tr.map((r) => r.distM.max)) } : null;
  return out;
}
const dMax = +process.env.T2284_DMAX || 0;
const res = process.argv.slice(2).map((w) => arm(w, dMax));
console.log(JSON.stringify(res, null, 1));
