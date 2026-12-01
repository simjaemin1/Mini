// (@regress 없음 — 러너 밖 · T1492 계측기 · 제품 무변 · 읽기만 · 프리로드로만 실린다)
// === scripts/t1492-famine-probe.js — 식량 빚 죽음이 어느 마을 · 어느 날에 · 무엇과 함께 났나(T1440 회부 5 · T1492 할 일 4) ==========
//   쓰는 법: NODE_OPTIONS="--require <t745-vclock> --require scripts/t1492-famine-probe.js" T1492_FP_OUT=<파일.json> node scripts/t577-server-run.js <날> <시드>
//   econ 날이 바뀔 때마다(마을 시뮬 틱 뒤 · 읽기만) 마을마다: 사람 · 식량 빚 죽음 누계(`_fdDeadTot`) · 곳간 식량 등가(econ `totalFoodEquivalent` — 하루치 단위) ·
//     그날 그 마을로 온 캐러밴 수 · 그 마을에서 떠난 캐러밴 수 · 걸린 날 평균(교역 장부 `tradeLog` 그날 줄 — 길이 길면 날이 는다) · 고립 귀환 수.
//   날마다 다 쌓지 않는다 — 10날마다 한 줄 + 식량 빚 죽음이 난 날은 그 마을 줄(그 앞 10날 곳간 · 교역 셈과 함께).
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module');
if (!process.env.T1492_FP_OUT || !/server[\\/]zone\.js$/.test(process.argv[1] || '')) return;
const ROOT = path.dirname(path.dirname(path.resolve(process.argv[1])));
const VF = path.join(ROOT, 'server', 'villages.js');
const OUT = process.env.T1492_FP_OUT;
const rec = { days: [], deaths: [], vil: {}, err: null };
const save = () => { try { fs.writeFileSync(OUT, JSON.stringify(rec)); } catch (e) {} };
let lastDay = -1, tlSeen = 0;
const acc = new Map();   // 마을 이름 → { in, out, td, tdn, iso }
const _p = Module._extensions['.js'];
Module._extensions['.js'] = function (m, filename) {
  const r = _p(m, filename);
  if (filename === VF) {
    const ex = m.exports, g = ex.onGameTick;
    if (typeof g === 'function') ex.onGameTick = function () {
      const out = g.apply(this, arguments);
      try { look(ex); } catch (e) { rec.err = String(e && e.stack).slice(0, 600); }
      return out;
    };
  }
  return r;
};
let E = null;
function look(ex) {
  const st = ex.__t1440 && ex.__t1440.state ? ex.__t1440.state() : null; if (!st || !st.world || !st.villages) return;
  const d = st.world.day | 0; if (d === lastDay) return;
  lastDay = d;
  if (!E) { try { E = require(path.join(ROOT, 'sim', 'economy-sim.js')); } catch (e) { E = null; } }
  const TL = st.world.tradeLog || [];
  if (tlSeen > TL.length) tlSeen = 0;   // 장부를 비웠다(다시 센다)
  for (let i = tlSeen; i < TL.length; i++) {
    const t = TL[i]; if (!t) continue;
    const a = acc.get(t.to) || { in: 0, out: 0, td: 0, tdn: 0, iso: 0 }; a.in++; if (t.abandoned) a.iso++; if (t.travelDays) { a.td += +t.travelDays; a.tdn++; } acc.set(t.to, a);
    const b = acc.get(t.from) || { in: 0, out: 0, td: 0, tdn: 0, iso: 0 }; b.out++; acc.set(t.from, b);
  }
  tlSeen = TL.length;
  const tenth = d % 10 === 0;
  const row = { d, pop: 0, fd: 0, vils: {} };
  for (const v of st.villages) {
    const e = v.econ; if (!e) continue;
    const pop = (e.npcs && e.npcs.length) || 0, fd = e._fdDeadTot || 0;
    let food = null; try { food = E && E.totalFoodEquivalent ? +E.totalFoodEquivalent(e).toFixed(1) : null; } catch (x) {}
    const V = rec.vil[v.name] || (rec.vil[v.name] = { fd: 0, first: null, series: [] });
    const a = acc.get(v.name) || { in: 0, out: 0, td: 0, tdn: 0, iso: 0 };
    if (fd > V.fd) { rec.deaths.push([d, v.name, fd - V.fd, pop, food, a.in, a.out, a.tdn ? +(a.td / a.tdn).toFixed(2) : null]); if (V.first == null) V.first = d; V.fd = fd; }
    if (tenth) { V.series.push([d, pop, fd, food, a.in, a.out, a.tdn ? +(a.td / a.tdn).toFixed(2) : null, a.iso]); acc.set(v.name, { in: 0, out: 0, td: 0, tdn: 0, iso: 0 }); }
    row.pop += pop; row.fd += fd;
  }
  if (tenth) { rec.days.push([d, row.pop, row.fd]); save(); }
}
process.on('exit', save);
