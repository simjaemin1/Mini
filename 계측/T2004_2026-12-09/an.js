// T2004 표 — node an.js  (obs-<팔>.s<시드>.json · sw-<팔>.s<시드>.json)
const fs = require('fs'); const D = '/tmp/t2004/';
const ARMS = ['canon', 'on', 'fake'], SEEDS = [1020, 7, 42], DAYS = ['100', '250', '400'];
const rd = (f) => { try { return JSON.parse(fs.readFileSync(D + f, 'utf8')); } catch (e) { return null; } };
const isTrap = (r) => { const h = r.hcap != null ? r.hcap : r.housing; return r.N - h >= 3 && r.wood < 1; };
const med = (a) => { a = a.filter((x) => x != null).sort((x, y) => x - y); return a.length ? a[a.length >> 1] : null; };
const f1 = (x) => x == null ? '-' : (+x).toFixed(2);
const sbc = (a, s) => { try { const t = fs.readFileSync(D + a + '-' + s + '.txt', 'utf8'); const m = t.match(/판 (\/tmp\/sbc-\w+)/); if (!m || !/^rc=/m.test(t)) return null; const j = JSON.parse(fs.readFileSync(m[1] + '/sbc-' + s + '.json', 'utf8')); const fd = JSON.parse(fs.readFileSync(m[1] + '/sbc-' + s + '.fd-deaths.json', 'utf8')); const g = t.match(/(같음|다름) 1\/1/); const dv = t.match(/econ 날 지문 날 (\d+) 갈림/); return { e8: j.eight, empty: j.empty, dis: j.dissolved, fd: fd.fdDeadTot, same: g && g[1], div: dv && +dv[1] }; } catch (e) { return null; } };
for (const s of SEEDS) {
  console.log(`\n=== 시드 ${s} ===`);
  for (const a of ARMS) { const r = sbc(a, s); if (r) console.log(`${a.padEnd(6)} 판: ${r.same}${r.div ? ' (econ 날 ' + r.div + ' 갈림)' : ''} · 사람 ${r.e8.pop} · 굶어 죽음 ${r.fd} · 빈 ${r.empty} · 소멸 ${r.dis} · 여덟 수 ${JSON.stringify(r.e8)}`); }
  const base = rd(`obs-canon.s${s}.json`); const T400 = base && base.snaps['400'] ? Object.keys(base.snaps['400']).filter((n) => isTrap(base.snaps['400'][n])) : [];
  const T250 = base && base.snaps['250'] ? Object.keys(base.snaps['250']).filter((n) => isTrap(base.snaps['250'][n])) : [];
  const SET = [...new Set([...T250, ...T400])];
  console.log('정본 덫 마을(날 250 ∪ 400):', SET.join(' '));
  for (const a of ARMS) { const o = rd(`obs-${a}.s${s}.json`); if (!o) { console.log(a, '없음'); continue; }
    const cnt = DAYS.map((d) => o.snaps[d] ? Object.values(o.snaps[d]).filter(isTrap).length : '-');
    const S = o.snaps['400'] || o.snaps[Object.keys(o.snaps).sort((x, y) => y - x)[0]]; const pop = Object.values(S).reduce((t, r) => t + r.N, 0);
    // 덫 마을 나무 값 ÷ 같은 크기(사람 ±25 %) 덫 아닌 마을 값 가운데 — 날 250 · 400 의 덫 마을 평균
    const ratio = (d) => { const X = o.snaps[d]; if (!X) return null; const R = Object.values(X); const tr = R.filter(isTrap); if (!tr.length) return null;
      const rs = tr.map((r) => { const m = med(R.filter((u) => !isTrap(u) && Math.abs(u.N - r.N) <= 0.25 * r.N).map((u) => u.price)); return m ? r.price / m : null; }).filter((x) => x != null); return rs.length ? rs.reduce((t, x) => t + x, 0) / rs.length : null; };
    // 정본 덫 집합(SET)의 같은 마을로 견줌 — 값 비 · 들어온 나무
    const setRatio = (d) => { const X = o.snaps[d]; if (!X) return null; const R = Object.values(X); const rs = SET.filter((n) => X[n]).map((n) => { const r = X[n]; const m = med(R.filter((u) => !SET.includes(u.name) && Math.abs(u.N - r.N) <= 0.25 * r.N).map((u) => u.price)); return m ? r.price / m : null; }).filter((x) => x != null); return rs.length ? rs.reduce((t, x) => t + x, 0) / rs.length : null; };
    for (const n in S) S[n].name = n; for (const d of DAYS) if (o.snaps[d]) for (const n in o.snaps[d]) o.snaps[d][n].name = n;
    const own = SET.reduce((t, n) => t + ((S[n] || {}).ownWood || 0), 0), inn = SET.reduce((t, n) => t + ((S[n] || {}).inWood || 0), 0);
    const ownAll = Object.values(S).reduce((t, r) => t + r.ownWood, 0), inAll = Object.values(S).reduce((t, r) => t + r.inWood, 0);
    const nonTrapPrice = med(Object.values(S).filter((r) => !SET.includes(r.name)).map((r) => r.price));
    const sw = rd(`sw-${a}.s${s}.json`); let lj = 0, all = 0, ljd = 0; if (sw) for (const n of SET) { const X = sw[n]; if (!X) continue; for (const B of ['a', 'b']) for (const [k, c] of Object.entries(X[B] || {})) { all += c; if (/^lumberjack /.test(k)) lj += c; } ljd += X.ljd | 0; }
    const buildT = SET.reduce((t, n) => t + ((S[n] || {}).buildT || 0), 0);
    console.log(`${a.padEnd(6)} 사람(관찰 날400) ${pop} · 덫 마을 날 100/250/400 ${cnt.join('/')} · 덫 값 비(그날 덫) ${f1(ratio('250'))}/${f1(ratio('400'))} · 정본 덫 집합 값 비 ${f1(setRatio('250'))}/${f1(setRatio('400'))} · 집합 들어온 나무 제것 ${own.toFixed(0)} 남의것 ${inn.toFixed(0)} (세계 ${ownAll.toFixed(0)} · ${inAll.toFixed(0)}) · 덫 아닌 마을 값 가운데 ${f1(nonTrapPrice)} · 집합 buildT ${buildT.toFixed(1)} · 피커 나무꾼 ${lj}/${all} · 나무꾼 선 날 ${ljd}${o.fake ? ' · 가짜 일 ' + JSON.stringify(o.fake) : ''}`);
  }
}
