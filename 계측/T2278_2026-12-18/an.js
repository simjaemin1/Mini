// T2278 표 — node an.js  (/tmp/t2278 의 obs-<팔>.s<시드>.json · sbc-<팔>-<시드>.json · fd-<팔>-<시드>.json · <팔>-<시드>.txt)
const fs = require('fs'); const D = process.env.T2278_DIR || '/tmp/t2278/';
const SEEDS = [1020, 7, 42];
const rd = (f) => { try { return JSON.parse(fs.readFileSync(D + f, 'utf8')); } catch (e) { return null; } };
const isTrap = (r) => { const h = r.hcap != null ? r.hcap : r.housing; return r.N - h >= 3 && r.wood < 1; };
const sbc = (a, s) => { try { const t = fs.readFileSync(D + a + '-' + s + '.txt', 'utf8'); const j = rd('sbc-' + a + '-' + s + '.json'); const fd = rd('fd-' + a + '-' + s + '.json'); const g = t.match(/(같음|다름) 1\/1/); const dv = t.match(/econ 날 지문 날 (\d+) 갈림/); return { pop: j.eight.pop, empty: j.empty, fd: fd.fdDeadTot, same: g && g[1], div: dv && +dv[1] }; } catch (e) { return null; } };
const JOBS = ['fisher', 'hunter', 'forager', 'farmer', 'lumberjack', 'mason', 'miner'];
const FISH_SP = new Set(['fish', 'oyster', 'seaweed', 'anchovy', 'carp', 'cod', 'crab', 'herring', 'octopus', 'pollock', 'salmon', 'sardine', 'shrimp', 'squid', 'trout', 'barbel', 'catfish', 'crucian', 'eel', 'loach', 'mandarin', 'minnow', 'snakehead', 'sweetfish']);   // 날 물고기(server/fish-goods species + fish · 굴 · 미역) — 말린 · 절인 것은 뺌
const FISHY = (k) => FISH_SP.has(k);
const rotOf = (o, d) => { const R = (o.rot || {})[d] || {}; const g = { fish: 0, vegetable: 0, meat: 0, all: 0 }; for (const [k, x] of Object.entries(R)) { g.all += x; if (FISHY(k)) g.fish += x; else if (k === 'vegetable') g.vegetable += x; else if (k === 'meat') g.meat += x; } return g; };
for (const s of SEEDS) {
  console.log(`\n=== 시드 ${s} ===`);
  for (const a of ['off', 'on']) {
    const r = sbc(a, s), o = rd(`obs-${a}.s${s}.json`); if (!r || !o) { console.log(a, '없음'); continue; }
    const S = o.snaps['400'] || {}; const J = {}; for (const v of Object.values(S)) for (const k of JOBS) J[k] = (J[k] || 0) + ((v.jobs || {})[k] || 0);
    const r365 = rotOf(o, '365'), r400 = rotOf(o, '400');
    const traps = ['100', '250', '400'].map((d) => o.snaps[d] ? Object.values(o.snaps[d]).filter(isTrap).length : '-').join('/');
    console.log(`${a.padEnd(4)} ${r.same}${r.div ? ' (econ 날 ' + r.div + ' 갈림)' : ''} · 사람 ${r.pop} · 굶어 죽음 ${r.fd} · 빈 ${r.empty} · 덫 ${traps}`);
    console.log(`     직업 날400 ${JOBS.map((k) => k + ' ' + J[k]).join(' · ')}`);
    console.log(`     썩음 해1(날 1~365) 물고기 ${r365.fish.toFixed(0)} · 채소 ${r365.vegetable.toFixed(0)} · 고기 ${r365.meat.toFixed(0)} · 모두 ${r365.all.toFixed(0)} | 날 400 누계 물고기 ${r400.fish.toFixed(0)} · 채소 ${r400.vegetable.toFixed(0)} · 고기 ${r400.meat.toFixed(0)} · 모두 ${r400.all.toFixed(0)}`);
    const L = (o.lo || {})['400'] || {}; console.log('     바닥 밑 읽음(날400 누계) ' + Object.entries(L).sort((x, y) => y[1].n - x[1].n).slice(0, 8).map(([k, x]) => `${k} n${x.n} 가운데 ${+x.med.toPrecision(3)} 최저 ${+x.min.toPrecision(3)}${x.zero ? ' 0값 ' + x.zero : ''}`).join(' · '));
    const st = (o.stat || {})['400']; if (st) { const tn = Object.values(st.n).reduce((t, x) => t + x, 0), tl = Object.values(st.lo).reduce((t, x) => t + x, 0); console.log(`     고름 읽음 ${tn} · 바닥 밑 ${tl} (${(100 * tl / tn).toFixed(1)} %)`); }
  }
}
for (const a of ['d2114', 'd2154', 'd2216']) { const r = sbc(a, 1020), o = rd(`obs-${a}.s1020.json`); if (!o) { console.log(a, '없음'); continue; }
  const traps = ['100', '250', '400'].map((d) => o.snaps[d] ? Object.values(o.snaps[d]).filter(isTrap).length : '-').join('/');
  console.log(`덧 ${a} 1020 · 사람 ${r ? r.pop : '-'} · 굶어 ${r ? r.fd : '-'} · 빈 ${r ? r.empty : '-'} · 덫 마을 날 100/250/400 ${traps}`); }
