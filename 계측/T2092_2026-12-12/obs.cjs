'use strict';
// (@regress 없음 — 러너 밖 · T2092 관찰기 · 읽기만 · 값 무변) 존 아이에서: 부팅 뒤 곧 · 그 뒤 econ 날마다 한 줄 → T2092_OUT(jsonl)
//   공식 날(zone-config: (지금 − epoch) ÷ 하루) · econ 날 · 마을 마지막 벽시계 날(lastGameDay) · 하늘 phase · 철(공식 날 · econ 날) ·
//   사람 · 곳간 식량(식량 값) · 굶어 죽음 누계 · 길 위 캐러밴 · 쥔 캐러밴 몸 칸 · 마을 밭(심은 칸 수 · 심은 날 가운데) · 벽시계 V
const fs = require('fs');
const OUT = process.env.T2092_OUT;
if (!OUT || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
let V = null, E = null, ZC = null, CR = null, EV = null, dPrev = null, n = 0;
function row(st, tag) {
  const W = st.world, now = Date.now(), dl = ZC.WORLD.dayLengthMs, ep = ZC.WORLD.worldEpoch || 0, fd = Math.floor((now - ep) / dl);
  let pop = 0, fe = 0, fdDead = 0, plots = 0; const pd = [];
  for (const v of W.villages) {
    pop += (v.npcs || []).length; try { fe += E.totalFoodEquivalent(v); } catch (e) {} fdDead += v._fdDeadTot | 0;
    for (const k of ['fields', 'plots', 'farmPlots']) if (Array.isArray(v[k])) for (const f of v[k]) { plots++; const p = f && (f.plantedDay ?? f.sownDay ?? f.day); if (Number.isFinite(p)) pd.push(p); }
  }
  pd.sort((a, b) => a - b);
  let cal = null; try { const c = EV.calendarOf(W.day | 0); cal = c && (c.season || c.name || c.seasonKey) + ':' + c.dayOfSeason; } catch (e) {}
  let sea = null; try { sea = CR.seasonOfDay(fd); } catch (e) {}
  return { tag, n: n++, V: now, epoch: ep, formulaDay: fd, econDay: W.day | 0, lastGameDay: st.lastGameDay, phase: +ZC.worldPhase(now).toFixed(4), seasonFormula: sea, calEcon: cal,
    pop, fe: Math.round(fe), fdDead, caravans: (W.caravans || []).length, t1034Held: st._t1034Saved ? st._t1034Saved.size : null, plots, plotMid: pd.length ? pd[pd.length >> 1] : null };
}
const t = setInterval(() => {
  if (!V) V = find(/[\\/]server[\\/]villages\.js$/); if (!E) E = find(/[\\/]sim[\\/]economy-sim\.js$/);
  if (!ZC) ZC = find(/[\\/]server[\\/]zone-config\.js$/); if (!CR) CR = find(/[\\/]server[\\/]crops\.js$/); if (!EV) EV = find(/[\\/]server[\\/]events\.js$/);
  if (!V || !E || !ZC || !V.__t1551) return; const st = V.__t1551.st(); if (!st || !st.ready || !st.world) return;
  const d = st.world.day | 0;
  if (dPrev == null || d !== dPrev) { dPrev = d; try { fs.appendFileSync(OUT, JSON.stringify(row(st, n ? 'day' : 'boot')) + '\n'); } catch (e) { fs.appendFileSync(OUT, JSON.stringify({ err: String(e && e.stack || e) }) + '\n'); } }
}, 2000);
if (t.unref) t.unref();
