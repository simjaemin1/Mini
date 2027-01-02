// (제품 무변 · 읽기만) T1699 장부 탐침 — hunt-probe(T1662) 뒤에 --require 로 싣는다(존 아이에서만).
//   ① 곳간 장부: 마을 곳간(econ.storage)을 Proxy 로 감싸 먹을 것 품목에 쓰는 줄마다 식량등가 증분을 "부른 자리(함수:줄<함수<함수)"로 센다.
//      머리(창 앞 곳간) + Σ 쓰기 = 꼬리 — 틈 = 꼬리 − 머리 − Σ 쓰기(Proxy 를 거치지 않은 길 · 무게가 바뀐 몫).
//      econ 식 산출(`addProduce`)은 그 줄을 낸 econ 사람의 직업을 붙인다(`tickVillage` 의 jobScale 줄 앞에서 읽기만).
//   ② 직업-날(econ 사람 · 몸 simJob) · 몸 손에 든 먹을 것(창 끝).
//   ③ 굶는 다섯 마을(날 60 ~ 110)로 가는 먹을 것 다리 깔때기 — T1678 자리 그대로(첫째 화물 고리 · 읽기만).
//   쓰는 파일: <OUT>.led.jsonl(창 × 마을) · <OUT>.fun.jsonl(날 × 보내는 마을 × 받는 마을) · <OUT>.top.jsonl(다섯 마을 날 줄) · <OUT>.err
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module');
if (!process.env.T1699_OUT || !/server[\\/]zone\.js$/.test(process.argv[1] || '')) return;
const ROOT = path.join(__dirname, '..', '..', '..');
const VF = path.join(ROOT, 'server', 'villages.js'), EF = path.join(ROOT, 'sim', 'economy-sim.js');
const SIM2 = path.join('sim', 'economy-sim-v2.js'), SIM1 = path.join('sim', 'economy-sim.js');
const OUT = process.env.T1699_OUT, WIN = parseInt(process.env.T1699_WIN || '10', 10) || 10, LAST = parseInt(process.env.T1699_LAST || '129', 10);
const LJ = OUT + '.led.jsonl', FJ = OUT + '.fun.jsonl', TJ = OUT + '.top.jsonl', ERR = OUT + '.err';
for (const f of [LJ, FJ, TJ, ERR]) { try { fs.unlinkSync(f); } catch (e) {} }
const TOP = (process.env.T1699_TOP || '광산1,임업5,농촌14,광산3,농촌6').split(',');
const FD0 = parseInt(process.env.T1699_FD0 || '60', 10), FD1 = parseInt(process.env.T1699_FD1 || '110', 10);
const err = (e) => { try { fs.appendFileSync(ERR, String(e && e.stack || e) + '\n'); } catch (e2) {} };
const G = globalThis;
// ── 소스 주입(값 · 차례 무변 — 전역 함수가 없으면 안 부른다) ──
const _c = Module.prototype._compile;
function rep(c, a, b, tag) { const n = c.split(a).length - 1; if (n !== 1) { console.error('T1699 자리 ' + n + '개: ' + tag); process.exit(3); } return c.replace(a, () => b); }
Module.prototype._compile = function (c, f) {
  if (f.endsWith(SIM1)) {
    c = rep(c, "    const jobScale = npc.currentJob === 'fisher'", "    globalThis.__t1699job = npc.currentJob;\n    const jobScale = npc.currentJob === 'fisher'", 'job');
  }
  if (f.endsWith(SIM2)) {
    c = rep(c, 'while (caravansLaunched + currentlyTrading < spareCap) {', 'globalThis.__fw && globalThis.__fw(a, day, spareCap, currentlyTrading);\n    while (caravansLaunched + currentlyTrading < spareCap) { globalThis.__fi && globalThis.__fi(a, day);', 'fw');
    c = rep(c, 'const candidates = _exportCandidatesV2(a, N);', 'const candidates = _exportCandidatesV2(a, N); globalThis.__fc && globalThis.__fc(a, candidates, _nbList);', 'fc');
    c = rep(c, '          const totalProfit = profitPerUnit * N_units;', '          const totalProfit = profitPerUnit * N_units; globalThis.__fl && globalThis.__fl(cand.res, b, totalProfit, N_units, dist);', 'fl');
    c = rep(c, '      if (!best) break;', '      if (!best) { globalThis.__fb && globalThis.__fb(null, 0); break; }', 'fbn');
    c = rep(c, '      if (best.profit <= lp.mv * tripDays * (1 - 0.5 * slack)) break;', '      globalThis.__fb && globalThis.__fb(best, lp.mv * tripDays * (1 - 0.5 * slack));\n      if (best.profit <= lp.mv * tripDays * (1 - 0.5 * slack)) break;', 'fb');
    c += '\n;globalThis.__V2b = { phi: _t825FoodPer, exp: _exportCandidatesV2, tdd: travelDaysForDistance, vd: (x, y) => v1.villageDist(x, y) };\n';
  }
  return _c.call(this, c, f);
};
// ── ① 곳간 장부 ──
let EC = null;
const PX = new WeakSet();
const W = new Map();               // econ → Map(item → 무게)
const LED = new Map();             // econ → { head, headC, fl: Map(key → [FE, n]) }
let inTrap = 0;
function wOf(v, r) { let m = W.get(v); if (!m) W.set(v, m = new Map()); let x = m.get(r); if (x === undefined) { try { x = EC ? +EC.storageFoodPer(v, r) || 0 : 0; } catch (e) { x = 0; } m.set(r, x); } return x; }
function rawFE(v, st) { let s = 0; for (const r of Object.keys(st)) { const n = +st[r] || 0; if (!n) continue; const w = wOf(v, r); if (w > 0) s += n * w; } return s; }
function site() {
  const pst = Error.prepareStackTrace, lim = Error.stackTraceLimit;
  Error.prepareStackTrace = (_, cs) => cs; Error.stackTraceLimit = 8;
  const o = {}; Error.captureStackTrace(o, site); const cs = o.stack;
  Error.prepareStackTrace = pst; Error.stackTraceLimit = lim;
  const out = []; let first = true;
  if (Array.isArray(cs)) for (const f of cs) {
    const fn = f.getFileName() || ''; if (fn === __filename) continue;
    const nm = f.getFunctionName() || '?';
    if (first) { out.push(nm + ':' + path.basename(fn).replace(/\.js$/, '') + ':' + f.getLineNumber()); first = false; } else out.push(nm);
    if (out.length >= 3) break;
  }
  return out.join('<');
}
function wrap(v) {
  const tgt = v.storage; if (!tgt || PX.has(tgt)) return;
  const L = LED.get(v); const fe0 = rawFE(v, tgt);
  if (L) { const k = 'REWRAP'; const a = L.fl.get(k) || [0, 0]; a[0] += fe0 - (L.lastFE != null ? L.lastFE : fe0); a[1]++; L.fl.set(k, a); }
  const px = new Proxy(tgt, {
    set(t, k, val) {
      if (typeof k === 'string' && !inTrap) {
        const w = wOf(v, k);
        if (w > 0) {
          const d = ((+val || 0) - (+t[k] || 0)) * w;
          if (d) {
            inTrap++;
            try {
              let s = site();
              if (s.startsWith('addProduce')) s += '|' + (G.__t1699job || '?');
              const key = s + '|' + k;
              const LL = LED.get(v); if (LL) { const a = LL.fl.get(key); if (a) { a[0] += d; a[1]++; } else LL.fl.set(key, [d, 1]); }
            } catch (e) { err(e); } finally { inTrap--; }
          }
        }
      }
      t[k] = val; return true;
    },
    deleteProperty(t, k) {
      if (typeof k === 'string' && !inTrap) { const w = wOf(v, k); const d = -(+t[k] || 0) * w; if (w > 0 && d) { inTrap++; try { const key = site() + '|DEL|' + k; const LL = LED.get(v); if (LL) { const a = LL.fl.get(key) || [0, 0]; a[0] += d; a[1]++; LL.fl.set(key, a); } } catch (e) { err(e); } finally { inTrap--; } } }
      delete t[k]; return true;
    },
  });
  PX.add(px);
  v.storage = px;
  if (!L) LED.set(v, { head: fe0, hs: (EC ? +EC.storageFoodEquivalent(v) : 0), fl: new Map(), lastFE: fe0 });
}
// ── ②' 손 장부(몸 inventory) — 같은 Proxy 꼴 · 쓴 자리 × 몸 직업 × 품목 ──
const INV = new Map();             // pid → { t:원본, px, vil:마을이름, e:econ }
const HF = new Map();              // 마을이름 → Map(key → [FE, n, 개수])
function hfAdd(vn, key, d, q) { let m = HF.get(vn); if (!m) HF.set(vn, m = new Map()); const a = m.get(key); if (a) { a[0] += d; a[1]++; a[2] += q; } else m.set(key, [d, 1, q]); }
function invFE(e, inv) { let s = 0; for (const k of Object.keys(inv)) { const q = +inv[k] || 0; if (q > 0) { const w = wOf(e, k); if (w > 0) s += q * w; } } return s; }
function wrapInv(pid, p, vn, e) {
  const tgt = p.inventory; if (!tgt || typeof tgt !== 'object') return;
  const o = INV.get(pid);
  if (o && o.px === tgt) return;
  if (o && o.t !== tgt) { const d = invFE(e, tgt) - invFE(e, o.t); if (d) hfAdd(vn, 'SWAP|' + (p.simJob || '-') + '|*', d, 0); }
  const px = new Proxy(tgt, {
    set(t, k, val) {
      if (typeof k === 'string' && !inTrap) { const w = wOf(e, k); const q = (+val || 0) - (+t[k] || 0); if (w > 0 && q) { inTrap++; try { hfAdd(vn, site() + '|' + (p.simJob || '-') + '|' + k, q * w, q); } catch (er) { err(er); } finally { inTrap--; } } }
      t[k] = val; return true;
    },
    deleteProperty(t, k) {
      if (typeof k === 'string' && !inTrap) { const w = wOf(e, k); const q = -(+t[k] || 0); if (w > 0 && q) { inTrap++; try { hfAdd(vn, site() + '|DEL|' + (p.simJob || '-') + '|' + k, q * w, q); } catch (er) { err(er); } finally { inTrap--; } } }
      delete t[k]; return true;
    },
  });
  p.inventory = px; INV.set(pid, { t: tgt, px, vil: vn, e, job: p.simJob });
}
function sweepInv(st) {
  const P = st.deps && st.deps.players; if (!P) return;
  const seen = new Set();
  for (const vil of (st.villages || [])) { const e = vil.econ; if (!e) continue; for (const pid of (vil.npcPids || [])) { const p = P.get(pid); if (!p) continue; seen.add(pid); wrapInv(pid, p, vil.name, e); } }
  for (const [pid, o] of INV) if (!seen.has(pid)) { const p = P.get(pid); const fe = invFE(o.e, o.t); if (fe) hfAdd(o.vil, (p ? 'LEFT' : 'GONE') + '|' + (o.job || '-') + '|*', -fe, 0); INV.delete(pid); }
}
// ── ③ 깔때기 ──
const FUN = new Map();             // `${d}|${a}|${b}` → { s, cand:{r:surplus}, best:[res,bName,profit], fbest, td }
const AW = new Map();              // `${d}|${a}` → { w, it, run }
let cur = null, DAY = -1, ON = false;
const isTop = (v) => TOP.includes(v.name);
const TOPV = new Map();            // 이름 → econ(다섯 마을)
const phi = (v, r) => { try { return G.__V2b.phi(v, r) > 0; } catch (e) { return false; } };
function fk(d, a, b) { const k = d + '|' + a + '|' + b; let o = FUN.get(k); if (!o) FUN.set(k, o = { s: 0, cand: null, legs: 0, pos: 0, fbest: null, won: null, lau: 0, near: 0, skipLoop: 0 }); return o; }
G.__fw = function (a, day, spare, trading) {
  ON = day >= FD0 && day <= FD1; if (!ON) return;
  AW.set(day + '|' + a.v.name, { w: spare - trading });
  if (spare - trading <= 0) {
    try { const cs = G.__V2b.exp(a, a.v.npcs.length).filter((c) => phi(a.v, c.res)); if (cs.length) for (const tv of TOPV.values()) { if (tv === a.v) continue; const o = fk(day, a.v.name, tv.name); o.skipLoop = 1; o.near = (a.v._near20 || []).includes(tv) ? 1 : 0; o.cand = o.cand || Object.fromEntries(cs.map((c) => [c.res, +(+c.surplus).toFixed(1)])); if (o.td == null) { try { o.td = +G.__V2b.tdd(G.__V2b.vd(a.v, tv)).toFixed(2); o.dist = +G.__V2b.vd(a.v, tv).toFixed(1); } catch (e) {} } } } catch (e) { err(e); }
  }
};
G.__fi = function (a, day) { cur = ON ? { a, day, legs: [] } : null; };
G.__fc = function (a, cands, nbList) {
  if (!cur) return; const fc = cands.filter((c) => phi(a.v, c.res)); cur.fc = fc;
  if (!fc.length) return;
  const nset = new Set(nbList || []);
  for (const tv of TOPV.values()) { if (tv === a.v) continue; const o = fk(cur.day, a.v.name, tv.name); o.near = nset.has(tv) ? 1 : 0; o.s = Math.max(o.s, 1); o.cand = o.cand || Object.fromEntries(fc.map((c) => [c.res, +(+c.surplus).toFixed(1)])); if (o.td == null) { try { o.td = +G.__V2b.tdd(G.__V2b.vd(a.v, tv)).toFixed(2); o.dist = +G.__V2b.vd(a.v, tv).toFixed(1); } catch (e) {} } }
};
G.__fl = function (r, b, prof, n, dist) {
  if (!cur || !isTop(b.v) || !phi(cur.a.v, r)) return;
  const o = fk(cur.day, cur.a.v.name, b.v.name); o.s = Math.max(o.s, prof > 0 ? 3 : 2); o.legs++; if (prof > 0) o.pos++;
  if (!o.fbest || prof > o.fbest[1]) o.fbest = [r, +prof.toPrecision(4), +(+n).toFixed(1)];
  if (o.td == null) { try { o.td = +G.__V2b.tdd(dist).toFixed(2); } catch (e) {} }
};
G.__fb = function (best, thr) {
  const c = cur; cur = null; if (!c) return;
  const tops = new Set(); for (const k of FUN.keys()) { const [d, a] = k.split('|'); if (+d === c.day && a === c.a.v.name) tops.add(k); }
  for (const k of tops) {
    const o = FUN.get(k); const bName = k.split('|')[2];
    if (best) { if (!o.won || best.profit > o.won[2]) o.won = [best.cand.res, best.b.v.name, +best.profit.toPrecision(4), +thr.toPrecision(4)]; }
    if (best && best.b.v.name === bName && phi(c.a.v, best.cand.res)) { o.s = Math.max(o.s, 4); if (best.profit > thr) { o.s = 5; o.lau++; } }
  }
};
// ── villages.js 틱 ──
const _p = Module._extensions['.js'];
Module._extensions['.js'] = function (m, filename) {
  const r = _p(m, filename);
  if (filename === EF) EC = m.exports;
  if (filename === VF) {
    const g = m.exports.onGameTick;
    let curDay = -1, wStart = 0;
    const jd = new Map();    // 마을 → { e:{job:days}, b:{job:days} }
    m.exports.onGameTick = function () {
      const out = g.apply(this, arguments);
      try {
        const st = m.exports.__t1662v && m.exports.__t1662v(); if (!st || !st.ready) return out;
        const d = (st.world && st.world.day) | 0;
        for (const vil of (st.villages || [])) if (vil.econ) { wrap(vil.econ); if (TOP.includes(vil.econ.name) && !TOPV.has(vil.econ.name)) TOPV.set(vil.econ.name, vil.econ); }
        if (curDay < 0) { curDay = d; wStart = d; sweepInv(st); return out; }
        if (d !== curDay) { dayEnd(st, curDay); curDay = d; sweepInv(st); }
      } catch (e) { err(e); }
      return out;
    };
    function dayEnd(st, day) {
      const P = st.deps && st.deps.players;
      for (const vil of (st.villages || [])) {
        const e = vil.econ; if (!e) continue;
        let o = jd.get(vil.name); if (!o) jd.set(vil.name, o = { e: {}, b: {} });
        for (const n of (e.npcs || [])) { const j = n.currentJob || '-'; o.e[j] = (o.e[j] || 0) + 1; }
        if (P) for (const pid of (vil.npcPids || [])) { const p = P.get(pid); if (!p) continue; const j = p.simJob || '-'; o.b[j] = (o.b[j] || 0) + 1; }
        if (isTop(e) && day >= 40 && day <= 130) {
          fs.appendFileSync(TJ, JSON.stringify({ d: day, name: vil.name, pop: (e.npcs || []).length, fe: +rawFE(e, e.storage).toFixed(1), sfe: +(EC ? EC.storageFoodEquivalent(e) : 0).toFixed(1), fd: e._fdDeadTot || 0 }) + '\n');
        }
      }
      if (day >= FD0 && day <= FD1) {
        // 그날 먹을 것이 남던 마을(1인 날수)과 다섯 마을까지 길 날
        const rows = [];
        for (const [k, o] of FUN) { const [dd] = k.split('|'); if (+dd !== day) continue; rows.push(Object.assign({ k }, o)); FUN.delete(k); }
        const vs = (st.villages || []).map((x) => x.econ).filter(Boolean);
        const pp = {}; for (const e of vs) { const n = (e.npcs || []).length; pp[e.name] = n ? +(rawFE(e, e.storage) / n).toFixed(1) : null; }
        fs.appendFileSync(FJ, JSON.stringify({ d: day, rows, pp }) + '\n');
      }
      if (((day + 1 - wStart) % WIN === 0) || day === LAST) {
        for (const vil of (st.villages || [])) {
          const e = vil.econ; if (!e) continue; const L = LED.get(e); if (!L) continue;
          const tail = rawFE(e, e.storage);
          const hfm = HF.get(vil.name); const hf = {}; if (hfm) for (const [k, a] of hfm) hf[k] = [+a[0].toFixed(3), a[1], +a[2].toFixed(3)]; HF.delete(vil.name);
          let hands = 0, handsN = 0;
          if (P) for (const pid of (vil.npcPids || [])) { const p = P.get(pid); if (!p || !p.inventory) continue; for (const k of Object.keys(p.inventory)) { const w = wOf(e, k); const q = +p.inventory[k] || 0; if (w > 0 && q > 0) { hands += q * w; handsN++; } } }
          const fl = {}; let sum = 0; for (const [k, a] of L.fl) { fl[k] = [+a[0].toFixed(3), a[1]]; sum += a[0]; }
          const o = jd.get(vil.name) || { e: {}, b: {} };
          fs.appendFileSync(LJ, JSON.stringify({ d0: day + 1 - WIN < wStart ? wStart : day + 1 - WIN, d1: day, name: vil.name, pop: (e.npcs || []).length, head: +L.head.toFixed(3), tail: +tail.toFixed(3), sum: +sum.toFixed(3), gap: +(tail - L.head - sum).toFixed(3), hs: +(L.hs || 0).toFixed(1), sfe: +(EC ? EC.storageFoodEquivalent(e) : 0).toFixed(1), fd: e._fdDeadTot || 0, hands: +hands.toFixed(1), jobE: o.e, jobB: o.b, fl, hf }) + '\n');
          L.head = tail; L.lastFE = tail; L.hs = EC ? +EC.storageFoodEquivalent(e) : 0; L.fl = new Map(); jd.set(vil.name, { e: {}, b: {} });
        }
      }
    }
  }
  return r;
};
