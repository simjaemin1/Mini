// (@regress 없음 — 계측 관찰기 · 러너 밖 · T1893 · 판정 0 · 제품 무접촉 · 세계에 안 씀) — 랩 `t17-metrics.js` 판.
//   NODE_OPTIONS 맨 앞 `--require`. T1893_OUT = 결과 JSON(해마다 중간 저장 + 끝). T1893_FROM = 적기 시작 날(기본 800 · 부팅 판 = 0).
//   T1893_FAKE = ka | kb — 첫 적는 날 머리에 쌀 −40 / 옷 −5(T1884 가짜 일 그대로).
//   마을-날마다: 사람 · 곳간 식량 날치(totalFoodEquivalent ÷ (N × 하루치)) · 쌓으려는 날 수(econ 이 그날 남긴 캐시 `_t1419N.d` · 끔 = 30) · 굶어 죽음 · 죽음 · 떠남(`_emigTot`) 누계 차 · 출생 ·
//   농부 · 나무꾼 · 광부 · 집 짓기 문(곳간 < 25 × 자 날치 · 자 = ⓒ 면 `_t1419N.d ÷ 30` · 그 밖 1).
'use strict';
const OUT = process.env.T1893_OUT;
if (OUT && /t17-metrics\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), Module = require('module');
  const ROOT = process.cwd(), V1F = path.join(ROOT, 'sim', 'economy-sim.js'), V2F = path.join(ROOT, 'sim', 'economy-sim-v2.js');
  const FROM = +(process.env.T1893_FROM || 800), FAKE = process.env.T1893_FAKE || '';
  const HOUSE_READ = /house/.test(process.env.T1437_READS || '') && !!process.env.T1419_FOOD_NEED;
  const meta = { from: FROM, fake: FAKE, env: { T1419_FOOD_NEED: process.env.T1419_FOOD_NEED || '', T1437_READS: process.env.T1437_READS || '' }, compiled: [] };
  const names = [], VI = new Map(), vIdx = (v) => { let i = VI.get(v); if (i == null) { i = names.length; VI.set(v, i); names.push(v.name); } return i; };
  // 마을-날 줄: [날, 마을, 사람, 곳간 날치×100, 쌓을 날×100, 굶어 죽음, 죽음, 떠남, 출생, 농부, 나무꾼, 광부, 집 문 낮음(0/1)]
  const rows = []; const world = []; // 날마다 [날, 교역 값, 사람 있는 마을 수]
  let V1 = null, first = true, W = null;
  const seenCar = new Set(); let tradeToday = 0;
  const save = () => { try { fs.writeFileSync(OUT, JSON.stringify({ meta, names, cols: ['d', 'vi', 'N', 'fd100', 'need100', 'fdDead', 'dead', 'emig', 'born', 'farm', 'lumb', 'mine', 'houseLow'], rows, wcols: ['d', 'trade', 'nv'], world })); } catch (e) { } };
  const wrapV1 = (m) => {
    if (m.__t1893 || typeof m.tickVillage !== 'function') return; m.__t1893 = 1; V1 = m;
    const t0 = m.tickVillage;
    m.tickVillage = function (v, d) {
      if (!(d >= FROM) || !v || !v.npcs) return t0.apply(this, arguments);
      const pre = new Set(v.npcs), fd0 = v._fdDeadTot || 0, dd0 = v._deadTot || 0, em0 = v._emigTot || 0;
      const x = t0.apply(this, arguments);
      try {
        const N = v.npcs.length; let b = 0; for (const p of v.npcs) if (!pre.has(p)) b++;
        const U = V1.DAILY_FOOD_CONSUMPTION || 1, fe = N > 0 ? V1.totalFoodEquivalent(v) / (N * U) : 0;
        const c = v._t1419N, need = (c && c.day === Math.floor(d)) ? c.d : (meta.env.T1419_FOOD_NEED ? null : 30);
        const k = v.counts || {};
        const gate = 25 * (HOUSE_READ && need != null ? need / 30 : 1);
        rows.push([d | 0, vIdx(v), N, Math.round(fe * 100), need == null ? -1 : Math.round(need * 100), (v._fdDeadTot || 0) - fd0, (v._deadTot || 0) - dd0, (v._emigTot || 0) - em0, b, k.farmer || 0, k.lumberjack || 0, k.miner || 0, N > 0 && fe < gate ? 1 : 0]);
      } catch (e) { meta.err1 = String(e.stack || e).slice(0, 300); }
      return x;
    };
  };
  const wrapV2 = (m) => {
    if (m.__t1893 || typeof m.tickWorldV2 !== 'function') return; m.__t1893 = 1;
    const t0 = m.tickWorldV2;
    m.tickWorldV2 = function (w) {
      if (!(w && w.day + 1 >= FROM)) return t0.apply(this, arguments);
      W = w;
      if (first) { first = false; meta.startDay = w.day;
        const ka = FAKE === 'ka' ? 'rice' : FAKE === 'kb' ? 'clothes' : null, amt = FAKE === 'ka' ? 40 : 5;
        if (ka) { let best = null; for (const v of w.villages) if (v.npcs && v.npcs.length && (!best || (v.storage[ka] || 0) > (best.storage[ka] || 0))) best = v;
          if (best) { const b0 = best.storage[ka] || 0; best.storage[ka] = Math.max(0, b0 - amt); meta.fakeDone = { res: ka, village: best.name, before: b0, after: best.storage[ka], day: w.day }; } } }
      const x = t0.apply(this, arguments);
      try {
        let tr = 0, nv = 0;
        for (const c of (w.caravans || [])) { if (!c || seenCar.has(c) || c.state !== 'outbound' || !c.from) continue; seenCar.add(c);
          const pc = c.from._priceCache || {}; for (const [r, a] of [[c.giveRes, c.giveAmt], [c.giveRes2, c.giveAmt2]]) if (r && a > 0) tr += a * (pc[r] || 0); }
        if (seenCar.size > 50000) { const keep = new Set(w.caravans || []); for (const c of seenCar) if (!keep.has(c)) seenCar.delete(c); }
        for (const v of w.villages) if (v.npcs && v.npcs.length) nv++;
        world.push([w.day, Math.round(tr), nv]);
        if ((w.day - (meta.startDay || 0)) % 365 === 0) save();
      } catch (e) { meta.err2 = String(e.stack || e).slice(0, 300); }
      return x;
    };
  };
  const _p = Module._extensions['.js'];
  Module._extensions['.js'] = function (m, filename) { const r = _p(m, filename); if (/\/sim\//.test(filename)) meta.compiled.push(path.relative(ROOT, filename)); if (filename === V1F) wrapV1(m.exports); if (filename === V2F) wrapV2(m.exports); return r; };
  process.on('exit', save);
  for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { save(); process.exit(143); });
}
