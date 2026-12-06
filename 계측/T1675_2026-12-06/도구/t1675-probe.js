'use strict';
// T1671 계측기(= T1664 계측기 · 예상 줄 호출만 T1671 켬이면 1인 흐름 × 사람 · ⓒ 0 으로 읽는다) — 옛 머리말: T1664 계측기 = T1645 계측기 + 장부의 뜻밖의 차(x)를 줄로 가르는 칸(제품 무변 · 읽기 · 로드 때 economy-sim 글에 계측 호출만 끼운다 · 곳간 쓰기는 Proxy 로 호출 자리(스택)별로 센다) + 앞날 걸음 골 날 k(t19.k).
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
const K = ['T1671_LEDGER_FLOW', 'T1619_BIRTH_AHEAD', 'T1297_BIRTH_FOOD', 'T1306_BIRTH_GRADE', 'T1438_DECAY', 'T1454_SLOW', 'T1536_DECAY_REST'];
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

const ES = path.join(ROOT, 'sim', 'economy-sim.js');
const T = { pred: new Map(), win: new Map(), sigs: [], sigId: new Map(), patched: 0, fcheck: 0, fn: 0 };
const _p0 = Module._extensions['.js'];
Module._extensions['.js'] = function (m, filename) {
  if (filename === ES) {
    const _c = m._compile;
    m._compile = function (src, fn) {
      const ed = (a, b) => { if (src.indexOf(a) < 0) { rec.err = (rec.err || '') + ' PATCH-MISS:' + a.slice(0, 40); return; } src = src.replace(a, b); T.patched++; };
      ed("  R.pC = C;\n}\nfunction t1452Day(", "  R.pC = C;\n  if (globalThis.__p1664) globalThis.__p1664(v, R, S1, N, [(v._t1452Fm && v._t1452Fm[d0]) || 0, T1671_LEDGER_FLOW ? N * _t1671Pp(R, _t1671Base(v, R, d0, Y), d0, d0, Y, s) : _t1452Nf(R, d0, d0, Y, F, s), T1671_LEDGER_FLOW ? 0 : (_t1452Cv(v, d0 - 1)[d0] || 0), C, R.rho * Math.max(0, S1)]);\n  if (globalThis.__q1675) globalThis.__q1675(v, R, d0, S1, N, Y, s, C);\n}\nfunction t1452Day(");
      ed("  R.d = d0; R.S = S1; R.fT = v._t368FoodTot || 0; R.eat = 0;", "  if (globalThis.__c1664 && g === 1) globalThis.__c1664(v, R, S1, farm1664);\n  R.d = d0; R.S = S1; R.fT = v._t368FoodTot || 0; R.eat = 0;");
      ed("  const g = d0 - R.d;\n  if (g > 0) {\n    const farm = (v._t368FoodTot || 0) - R.fT;", "  const g = d0 - R.d;\n  const farm1664 = (v._t368FoodTot || 0) - R.fT;\n  if (g > 0) {\n    const farm = (v._t368FoodTot || 0) - R.fT;");
      ed("  let x = R.S, minW = x, k = 0;\n  for (const [s, n] of _t1419Segs(d0, rel)) {", "  let x = R.S, minW = x, k = 0, k1664 = 0;\n  for (const [s, n] of _t1419Segs(d0, rel)) {");
      ed("      if (x < minW) minW = x;\n    }\n  }\n  const L = Math.min(R.hL, Y), w = L / Y;", "      if (x < minW) { minW = x; k1664 = k; }\n    }\n  }\n  const L = Math.min(R.hL, Y), w = L / Y;");
      ed("R.t19 = { day: d0, N, q, minW, buf };", "R.t19 = { day: d0, N, q, minW, buf, k: k1664, rel };");
      ed("R.w += 2; _t1452St.writes += 2;", "R.w += 2; _t1452St.writes += 2; if (globalThis.__h1675) globalThis.__h1675(v, R, d, nf / g);");
      ed("if (g === 1 && R.pN != null && R.pC > 0) R.x += ((S1 - R.S) - R.gap - R.pN) / R.pC;", "if (g === 1 && R.pN != null && R.pC > 0) R.x += ((S1 - R.S) - R.gap - R.pN) / R.pC; if (globalThis.__x1675) globalThis.__x1675(v, R, S1, g);");
      src += '\n' + fs.readFileSync(path.join(__dirname, 't1675-tail.js'), 'utf8') + '\n';
      return _c.call(this, src, fn);
    };
  }
  return _p0(m, filename);
};
// 곳간 쓰기를 호출 자리별로 센다
const sigOf = () => {
  const old = Error.stackTraceLimit; Error.stackTraceLimit = 9; const o = {}; Error.captureStackTrace(o); Error.stackTraceLimit = old;
  const L = String(o.stack).split('\n').slice(1), names = [];
  for (const ln of L) { const mm = /^\s*at (?:async )?([^ (]+)(?: \(([^)]*)\))?/.exec(ln); if (!mm) continue; let nm = mm[1]; if (/^(Object\.(set|deleteProperty)|Proxy|Reflect)/.test(nm) || nm === 'new') continue; if (/^(<anonymous>|Object\.<anonymous>|Array\.|Map\.|Set\.|Function\.)/.test(nm) || nm.indexOf('/') >= 0) { const w = mm[2] || mm[1]; const q = /([^/\\]+):(\d+):\d+/.exec(w); nm = (nm.split('.').pop() || 'anon') + '@' + (q ? q[1] + ':' + q[2] : '?'); } { const q2 = /([^/\\]+):(\d+):\d+\)?$/.exec(ln); if (q2 && names.length < 2 && nm.indexOf('@') < 0) nm += '@' + (/economy-sim-v2/.test(ln) ? 'v2' : /economy-sim/.test(ln) ? 'es' : 'x') + q2[2]; } names.push(nm); if (names.length >= 4) break; }
  if (/^sigOf/.test(names[0])) names.shift(); const sg = names.join('<'); let id = T.sigId.get(sg); if (id == null) { id = T.sigs.length; T.sigs.push(sg); T.sigId.set(sg, id); } return id;
};
const proxied = new WeakSet();
const fOf = (v, r, f0) => { if (f0.has(r)) return f0.get(r); let f = 0; try { const keys = Object.keys(v.storage), z = {}; for (const k of keys) z[k] = 0; z[r] = 1; const fv = Object.create(v); fv.storage = z; f = Ez().totalFoodEquivalent(fv); } catch (x) { f = 0; } f0.set(r, f); return f; };
function wrapStorage(v) {
  const s = v.storage; if (!s || proxied.has(s)) return;
  const raw = s;
  const px = new Proxy(raw, {
    set(t, k, val) {
      const old = t[k]; t[k] = val;
      if (typeof k === 'string' && old !== val) { const w = T.win.get(v); if (w) { const f = fOf(v, k, w.f0); if (f > 0) { const dl = (Number(val) || 0) - (Number(old) || 0); if (dl) { const id = sigOf() * 2 + (dl < 0 ? 1 : 0); w.a.set(id, (w.a.get(id) || 0) + dl * f); } } } }
      return true;
    },
    deleteProperty(t, k) { const old = t[k]; delete t[k]; if (typeof k === 'string' && old) { const w = T.win.get(v); if (w) { const f = fOf(v, k, w.f0); if (f > 0) { const id = sigOf() * 2 + 1; w.a.set(id, (w.a.get(id) || 0) - (Number(old) || 0) * f); } } } return true; },
  });
  proxied.add(px); v.storage = px;
}
function snap(v) { const f0 = new Map(), q0 = {}; for (const r of Object.keys(v.storage)) { const q = Number(v.storage[r]) || 0; q0[r] = q; if (q) fOf(v, r, f0); } return { f0, q0, a: new Map(), pre: null }; }
globalThis.__p1664 = function (v, R, S1, N, parts) {   // 하루 예상을 세운 직후(장부가 그날 칸을 연다)
  try { wrapStorage(v); const w = snap(v); w.parts = parts; w.N0 = N; w.S0 = S1; T.win.set(v, w); T.pred.set(R, w); } catch (e) { rec.err = String(e && e.stack).slice(0, 500); }
};
globalThis.__c1664 = function (v, R, S1, farm) {   // 하루가 닫히는 자리(어제 칸) — 줄을 낸다
  try {
    const w = T.win.get(v); if (!w || R.pN == null || !(R.pC > 0)) return;
    let seenS = 0, val = 0, dq = 0; const ent = {};
    for (const [id, a] of w.a) { ent[id] = Math.round(a * 1000) / 1000; seenS += a; }
    // 재평가 몫 Σ q1 (f1 − f0) · 곳간 낱개 차 Σ (q1 − q0) f0 와 견줌
    const f1 = new Map(); let S1chk = 0;
    for (const r of Object.keys(v.storage)) { const q = Number(v.storage[r]) || 0; const f0 = fOf(v, r, w.f0); const q0 = w.q0[r] || 0; dq += (q - q0) * f0; if (q || q0) { const ff = fOf(v, r, f1); val += q * (ff - f0); S1chk += q * ff; } }
    for (const r of Object.keys(w.q0)) if (!(r in v.storage)) { const f0 = fOf(v, r, w.f0); dq -= w.q0[r] * f0; }
    const rec1 = { d: R.d + 1, dS: S1 - R.S, farm, eat: R.eat, gap: R.gap, rot: R.rot, pN: R.pN, pC: R.pC, parts: w.parts, N0: w.N0, N1: (v.npcs || []).length, val, dq, seen: seenS, sg: ent, fchk: S1chk - S1, x0: R.x };
    (T.out || (T.out = new Map())).set(v, rec1);
  } catch (e) { rec.err = String(e && e.stack).slice(0, 500); }
};
let E = null;
const Ez = () => E || (E = require(path.join(ROOT, 'sim', 'economy-sim.js')));
let CAL = null; const yearLen = (d0) => { try { if (CAL === null) CAL = require(path.join(ROOT, 'server', 'calendar')); return (CAL && CAL.ON && typeof CAL.dateOf === 'function') ? CAL.dateOf(d0).yearLen : 365; } catch (x) { return 365; } };
const seen = new Map();   // 마을 이름 → 어제 명부 id 집합
const r1 = (x) => Math.round(x * 10) / 10;
function day(st, d) {
  const e = Ez();
  const V = { L: [], k: [], n: [], fe: [], fa: [], b: [], fd: [], dt: [], hc: [], r: [], q: [], se: [], mw: [], bf: [], ft: [], hi: [], H: [], d: [], x: [], pC: [], hL: [], S: [], t9d: [], t9n: [], Y: [], hA: [], W: [], G: [] };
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
    V.L.push(T.out && T.out.get(v) ? (T.out.get(v).d === ((v._t1452 && v._t1452.d) | 0) ? T.out.get(v) : null) : null); V.k.push(v._t1452 && v._t1452.t19 && v._t1452.t19.day === v._t1452.d ? v._t1452.t19.k : null);
    V.r.push(typeof v._t1306R === 'number' ? Math.round(v._t1306R * 1000) / 1000 : null);
    { let w = null, g = null; try { const o = globalThis.__w1675 ? globalThis.__w1675(v, d % 3 === 0) : null; if (o) { w = o.w; g = o.g; } } catch (x) { rec.err = (rec.err || '') + ' W:' + String(x && x.stack).slice(0, 300); } V.W.push(w); V.G.push(g); }
  }
  let w = 0; try { w = e.t1297WinterLeft(d) > 0 ? 1 : 0; } catch (x) { w = -1; }
  try { rec.Dr = e.t1437DroughtDays ? e.t1437DroughtDays() : null; } catch (x) {}
  rec.days.push({ d, w, V }); rec.sigs = T.sigs;
  if (rec.days.length % 20 === 0) save();
}
process.on('exit', save);
