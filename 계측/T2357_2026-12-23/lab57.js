// T2357 — 랩(전쟁실험실 · 빈 시작 · 마을 3 · 인구 40 · 씨 7) 광산촌의 날마다 광부 · 식량 날 수. node lab57.js <qs|-> <날> [씨] [배속]
//   T2352 probe.js 꼴 · 랩은 읽기만. qs 로 손잡이(예: T2093_SUBSIST_NO_FOOD=0&…)를 준다.
const { chromium } = require('playwright'); const path = require('path'); const LC = require('../../scripts/fixture-lab-clock');
(async () => {
  const [,, qs, days, seed = 7, sp = 350] = process.argv; const b = await chromium.launch({ args: ['--no-sandbox'] }); const p = await b.newPage({ viewport: { width: 1000, height: 900 } });
  await p.addInitScript(LC.init('0x9e3779b9')); await LC.noPaint(p);
  await LC.gotoLab(p, 'file://' + path.resolve(__dirname, '../../lab/전쟁실험실.html') + (qs !== '-' ? '?' + qs : ''));
  await p.waitForFunction(() => typeof window.lifeToggle === 'function' && typeof VILS !== 'undefined'); await LC.leanDraw(p);
  await p.evaluate(([sp, seed]) => { for (const [k, v] of [['nvil', 3], ['pop', 40], ['seed', seed]]) document.getElementById(k).value = String(v); const s = document.getElementById('simSpeed'); s.add(new Option('h', String(sp))); s.value = String(sp); lifeToggle(); }, [+sp, +seed]);
  const i = await p.evaluate(() => Math.max(0, VILS.findIndex((q) => q.role === 'mining'))); let d0 = null;
  for (;;) {
    const r = await p.evaluate((i) => { const v = VILS[i], e = v.econ, st = e.storage; const fe = EconEngine.totalFoodEquivalent ? EconEngine.totalFoodEquivalent(e) : null;
      return { day: v.day, N: e.npcs.length, miner: e.counts.miner || 0, fd: fe == null ? null : +(fe / e.npcs.length).toFixed(1), raw: +(((st.food || 0) + (st.fish || 0) + (st.meat || 0)) / e.npcs.length).toFixed(1), land: e.land.ore }; }, i);
    if (d0 == null) { d0 = r.day; console.log('econ 이름', await p.evaluate(() => Object.keys(window).filter((k) => /econ/i.test(k)).join(','))); }
    console.log(JSON.stringify(r)); if (r.day - d0 >= +days) break; await LC.untilDay(p, r.day + 1, i);
  }
  await b.close();
})().catch((e) => { console.error(e); process.exit(2); });
