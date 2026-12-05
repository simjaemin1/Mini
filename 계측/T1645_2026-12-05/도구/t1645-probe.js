'use strict';
// T1645 판 계측기 = T1619 계측기 + 마을별 날마다 장부 칸(뜻밖의 차 이력 x · 그날 하루치 pC · 문턱 식 입력 S·minW·buf·t19 날 · 한 해 길이 Y · 가뭄 Dr · 집 사람 H · 이력 전부 평균 흐름 hiA) — 제품 무변 · 읽기만(t1619NeedFood 를 부르지 않는다 — 캐시 `t19` 만 읽는다).
// T1619 판 계측기(T1585 계측기 + 문턱 곳간 q · 켬만 — `_t1452.t19.q`) — 옛 머리말:
// T1585 판 계측기 — 출생 곳간 문(T1297 + T1306) 끔 ↔ 켬을 날마다 마을별로 잰다(제품 무변 · 프리로드로만 · 읽기만).
//   쓰는 법: NODE_OPTIONS="--require <t745-vclock> --require <이 파일>" T1585_PROBE_OUT=<파일.json> node scripts/t577-server-run.js <날> <시드>
//   날마다(econ 하루가 바뀐 틱) 마을마다: 인구 n · 곳간 식량 일치 fe(`totalFoodEquivalent` — 출생 문이 읽는 그 값) · 농부 fa ·
//   새로 선 사람 b(어제 명부에 없던 id — 출생 · 이주 · 모두) · 굶어 죽음 누계 fd(`_fdDeadTot`) · 죽음 누계 dt(`_deadTot`) ·
//   출생 상한 hc(min(econ 주거, 지은 침상)) · 출생 문 비율 r(`_t1306R` — 켬만 · 끔이면 null) · 그날 겨울인가 w(`t1297WinterLeft > 0`).
const path = require('path'), fs = require('fs'), Module = require('module');
if (!process.env.T1585_PROBE_OUT || !/server[\\/]zone\.js$/.test(process.argv[1] || '')) return;
const ROOT = path.dirname(path.dirname(path.resolve(process.argv[1])));
const VF = path.join(ROOT, 'server', 'villages.js');
const OUT = process.env.T1585_PROBE_OUT;
const K = ['T1619_BIRTH_AHEAD', 'T1297_BIRTH_FOOD', 'T1306_BIRTH_GRADE', 'T1438_DECAY', 'T1454_SLOW', 'T1536_DECAY_REST'];
const rec = { knobs: Object.fromEntries(K.map((k) => [k, process.env[k] || ''])), vil: null, days: [], err: null };
const save = () => { try { fs.writeFileSync(OUT, JSON.stringify(rec)); } catch (e) {} };
const _p = Module._extensions['.js'];
Module._extensions['.js'] = function (m, filename) {
  if (filename === VF) {
    const _c = m._compile;
    m._compile = function (src, fn) { if (src.indexOf('__t1585v') < 0) src += '\n;module.exports.__t1585v = function () { return state; };\n'; return _c.call(this, src, fn); };
  }
  const r = _p(m, filename);
  if (filename === VF) {
    const g = m.exports.onGameTick; let lastDay = -1;
    m.exports.onGameTick = function () {
      const out = g.apply(this, arguments);
      try {
        const st = m.exports.__t1585v(), d = (st.world && st.world.day) | 0;
        if (d !== lastDay) { lastDay = d; day(st, d); }
      } catch (e) { rec.err = String(e && e.stack).slice(0, 600); save(); }
      return out;
    };
  }
  return r;
};
let E = null;
const Ez = () => E || (E = require(path.join(ROOT, 'sim', 'economy-sim.js')));
let CAL = null; const yearLen = (d0) => { try { if (CAL === null) CAL = require(path.join(ROOT, 'server', 'calendar')); return (CAL && CAL.ON && typeof CAL.dateOf === 'function') ? CAL.dateOf(d0).yearLen : 365; } catch (x) { return 365; } };
const seen = new Map();   // 마을 이름 → 어제 명부 id 집합
const r1 = (x) => Math.round(x * 10) / 10;
function day(st, d) {
  const e = Ez();
  const V = { n: [], fe: [], fa: [], b: [], fd: [], dt: [], hc: [], r: [], q: [], se: [], mw: [], bf: [], ft: [], hi: [], H: [], d: [], x: [], pC: [], hL: [], S: [], t9d: [], t9n: [], Y: [], hA: [] };
  const vs = (st.villages || []).filter((vil) => vil.econ);
  if (!rec.vil) rec.vil = vs.map((vil) => vil.name);
  for (const vil of vs) {
    const v = vil.econ, npcs = v.npcs || [];
    const ids = new Set(npcs.map((p) => p.id)), prev = seen.get(vil.name);
    let b = 0; if (prev) for (const id of ids) if (!prev.has(id)) b++;
    seen.set(vil.name, ids);
    let fe = 0; try { fe = e.totalFoodEquivalent ? e.totalFoodEquivalent(v) : ((v.storage && v.storage.food) || 0); } catch (x) { fe = (v.storage && v.storage.food) || 0; }
    const H = v.housing !== undefined ? v.housing : Infinity, MB = v._mapBeds !== undefined ? v._mapBeds : Infinity, hc = Math.min(H, MB);
    V.n.push(npcs.length); V.fe.push(r1(fe)); V.fa.push((v.counts && v.counts.farmer) || 0); V.b.push(b);
    V.fd.push(v._fdDeadTot || 0); V.dt.push(v._deadTot || 0); V.hc.push(isFinite(hc) ? r1(hc) : null);
    V.q.push(v._t1452 && v._t1452.t19 ? r1(v._t1452.t19.q) : null);
    V.se.push(v.surplusEMA ? r1(v.surplusEMA.food || 0) : null); V.mw.push(v._t1452 && v._t1452.t19 ? r1(v._t1452.t19.minW) : null); V.bf.push(v._t1452 && v._t1452.t19 ? r1(v._t1452.t19.buf) : null);
    V.ft.push(r1(v._t368FoodTot || 0)); { const R = v._t1452; let a = null; if (R && R.hL > 0) { const L = Math.min(30, R.hL); a = 0; for (let k = 1; k <= L; k++) a += R.hI[(((R.d - k) % 366) + 366) % 366]; a = r1(a / L); } V.hi.push(a); }

    { const R = v._t1452, T = R && R.t19; let H = null; try { H = e.t1159HomeN ? e.t1159HomeN(v) : null; } catch (x) {}
      V.H.push(H); V.d.push(R ? R.d : null); V.x.push(R ? Math.round(R.x * 1000) / 1000 : null); V.pC.push(R ? r1(R.pC * 1000) / 1000 : null); V.hL.push(R ? R.hL : null); V.S.push(R ? r1(R.S) : null);
      V.t9d.push(T ? T.day : null); V.t9n.push(T ? T.N : null);
      V.Y.push(R ? yearLen(R.d) : null);
      let hA = null; if (R && R.hL > 0) { const L = Math.min(R.hL, 366); let a = 0; for (let k = 1; k <= L; k++) a += R.hI[(((R.d - k) % 366) + 366) % 366]; hA = Math.round(a / L * 1000) / 1000; } V.hA.push(hA); }
    V.r.push(typeof v._t1306R === 'number' ? Math.round(v._t1306R * 1000) / 1000 : null);
  }
  let w = 0; try { w = e.t1297WinterLeft(d) > 0 ? 1 : 0; } catch (x) { w = -1; }
  try { rec.Dr = e.t1437DroughtDays ? e.t1437DroughtDays() : null; } catch (x) {}
  rec.days.push({ d, w, V });
  if (rec.days.length % 20 === 0) save();
}
process.on('exit', save);
