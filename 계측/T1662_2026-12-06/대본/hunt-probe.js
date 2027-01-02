// (제품 무변 · 읽기만) T1662 판 계측 — T1632 farm-probe 를 이어받고 사냥이 마르는 까닭 칸을 더한다. --require 로만 싣는다(존 아이에서만).
//   <OUT>.win.jsonl  : WIN 날(기본 10)마다 + LAST — 온 세계 칸(인구 · fd · 곳간 · 거둠 · 사냥 · 짐승 수 · 몸 장부 st · _t1195Stat · t1393Stat · _t1331Stat · 직업 분포)
//   <OUT>.vwin.jsonl : 같은 창마다 마을별 한 줄(짐승 종별 · 곁 20칸 · n/K · 번식 · 사냥 죽음 · 굶음 · 사냥꾼 몸 · 사냥꾼-날 · 든 마리 · 경로별 곳간 증분 · 곳간 · fd)
//   <OUT>.d0.json    : 첫 준비 틱 마을별 곳간(식량등가 · 1인 날수) · 세계 달력 칸 / <OUT>.first.json : 마을별 첫 거둠 날 · 그때까지 경로별 누계
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module');
if (!process.env.T1662_OUT || !/server[\\/]zone\.js$/.test(process.argv[1] || '')) return;
const ROOT = path.join(__dirname, '..', '..', '..'), VF = path.join(ROOT, 'server', 'villages.js'), EF = path.join(ROOT, 'sim', 'economy-sim.js'), WF = path.join(ROOT, 'server', 'wildlife.js'), BF = path.join(ROOT, 'server', 'beast-body.js');
const OUT = process.env.T1662_OUT, WIN = parseInt(process.env.T1662_WIN || '10', 10) || 10, LAST = parseInt(process.env.T1662_LAST || '199', 10);
const WJ = OUT + '.win.jsonl', VWJ = OUT + '.vwin.jsonl', D0 = OUT + '.d0.json', FJ = OUT + '.first.json';
for (const f of [WJ, VWJ, D0, FJ]) { try { fs.unlinkSync(f); } catch (e) {} }
const PATHS = ['huntToGranary', 'harvestToGranary', 'actToGranary', 'fishToGranary', 'woodToGranary', 'forageToGranary', 'mineToGranary'];
let EC = null, WL = null, curDay = -1, d0Done = false, depth = 0;
const inflow = new Map();      // econ → {path: FE 누계}
const firstH = new Map();      // econ → {day, cum:{...}}
const bvil = new Map();        // 짐승 무리터(vid) → {born, starve, hunt, seen, dayHunt}
const vprev = new Map();       // 마을 이름 → 지난 창 누계
const hunterDays = new Map();  // 마을 이름 → 사냥꾼-날 누계
let gprev = null;
const SFE = (v) => { try { return EC.storageFoodEquivalent(v); } catch (e) { return 0; } };
const bv = (v) => { let o = bvil.get(v); if (!o) bvil.set(v, o = { born: 0, starve: 0, hunt: 0, seen: 0, dayHunt: 0 }); return o; };
const cp = (o) => JSON.parse(JSON.stringify(o || null));
let patchedB = null;
function patchB(B) {
  if (!B || patchedB === B) return; patchedB = B;
  const bw = B.breedWeek; B.breedWeek = function (v) { const r = bw.apply(this, arguments); if (r) { const o = bv(v); o.born += r.born | 0; o.starve += r.died | 0; } return r; };
  const da = B.diedAt; B.diedAt = function (id, cause) { const b = B.W.bodies.get(id); const r = da.apply(this, arguments); if (r && b) { const o = bv(b.home); if ((cause || 'seen') === 'hunt') o.hunt++; else o.seen++; } return r; };
  const hu = B.hunt; B.hunt = function (v) { const r = hu.apply(this, arguments); if (r) bv(v).dayHunt++; return r; };
}
const _p = Module._extensions['.js'];
Module._extensions['.js'] = function (m, filename) {
  if (filename === VF) { const _c = m._compile; m._compile = function (src, fn) { if (src.indexOf('__t1662v') < 0) src += '\n;module.exports.__t1662v = function () { return state; }; module.exports.__t1662s = function () { return { h: _t1195Stat, b: (typeof _t1331Stat !== "undefined" ? _t1331Stat : null) }; };\n'; return _c.call(this, src, fn); }; }
  const r = _p(m, filename);
  if (filename === WF) WL = m.exports;
  if (filename === EF) {
    const E = m.exports; EC = E;
    for (const k of PATHS) {
      const f0 = E[k]; if (typeof f0 !== 'function') continue;
      E[k] = function (v) {
        if (depth > 0 || !v || !v.storage) return f0.apply(this, arguments);
        depth++; const a = SFE(v); let g; try { g = f0.apply(this, arguments); } finally { depth--; }
        const dFE = SFE(v) - a;
        let o = inflow.get(v); if (!o) inflow.set(v, o = {}); o[k] = (o[k] || 0) + dFE;
        if (k === 'harvestToGranary' && dFE > 0 && !firstH.has(v) && curDay >= 0) firstH.set(v, { day: curDay, cum: Object.assign({}, o) });
        return g;
      };
    }
  }
  if (filename === VF) {
    const g = m.exports.onGameTick;
    m.exports.onGameTick = function () {
      const out = g.apply(this, arguments);
      try {
        const st = m.exports.__t1662v(); if (!st.ready) return out;
        const d = (st.world && st.world.day) | 0;
        try { patchB(require(BF).current); } catch (e) {}
        if (!d0Done) { d0Done = true; day0(st, d); }
        if (d !== curDay) { if (curDay >= 0) emit(st, curDay); curDay = d; }
      } catch (e) { try { fs.appendFileSync(OUT + '.err', String(e && e.stack || e) + '\n'); } catch (e2) {} }
      return out;
    };
    function day0(st, d) {
      const w = {}; for (const k in (st.world || {})) { const x = st.world[k]; if (x == null || typeof x !== 'object') w[k] = x; }
      const rows = [];
      for (const vil of (st.villages || [])) { const e = vil.econ; if (!e) continue; const pop = (e.npcs && e.npcs.length) || 0, fe = SFE(e); rows.push({ name: vil.name, id: vil.dbId, pop, fe: +fe.toFixed(1), daysPP: pop ? +(fe / pop).toFixed(1) : null, store: Object.fromEntries(Object.entries(e.storage || {}).filter(([, q]) => q > 0).map(([k, q]) => [k, +(+q).toFixed(1)])) }); }
      fs.writeFileSync(D0, JSON.stringify({ day: d, world: w, villages: rows }));
    }
    function emit(st, day) {
      const P = st.deps && st.deps.players;
      for (const vil of (st.villages || [])) { let n = 0; if (P) for (const pid of (vil.npcPids || [])) { const p = P.get(pid); if (p && p.simJob === 'hunter') n++; } hunterDays.set(vil.name, (hunterDays.get(vil.name) || 0) + n); }
      if (!((day > 0 && day % WIN === 0) || day === LAST)) return;
      let B = null; try { B = require(BF).current; } catch (e) {}
      // 짐승 — 무리터별 종 · 곁
      const byV = new Map();
      if (B && B.W) for (const b of B.W.bodies.values()) { let o = byV.get(b.home); if (!o) byV.set(b.home, o = { n: 0, sp: {}, cells: [] }); o.n++; o.sp[b.sp] = (o.sp[b.sp] | 0) + 1; o.cells.push(b.cx, b.cy); }
      const S = m.exports.__t1662s();
      const jobs = {}; let pop = 0, fdAll = 0, feAll = 0, harvAll = 0, hunters = 0;
      const vrows = [];
      for (const vil of (st.villages || [])) {
        const e = vil.econ; if (!e) continue;
        const vid = vil.dbId != null ? vil.dbId : vil.name;
        let bodies = 0, hu = 0; const vj = {};
        if (P) for (const pid of (vil.npcPids || [])) { const p = P.get(pid); if (!p) continue; bodies++; const j = p.simJob || '-'; vj[j] = (vj[j] | 0) + 1; jobs[j] = (jobs[j] | 0) + 1; if (j === 'hunter') hu++; }
        const vp = (e.npcs && e.npcs.length) || 0, fd = e._fdDeadTot || 0, fe = SFE(e), harv = e._t368FoodTot || 0;
        pop += vp; fdAll += fd; feAll += fe; harvAll += harv; hunters += hu;
        const bo = byV.get(vid) || { n: 0, sp: {}, cells: [] };
        let near20 = 0, dmin = null; const cx = vil.ccx, cy = vil.ccy;
        if (cx != null) for (let i = 0; i < bo.cells.length; i += 2) { const dd = Math.max(Math.abs(bo.cells[i] - cx), Math.abs(bo.cells[i + 1] - cy)); if (dd <= 20) near20++; if (dmin == null || dd < dmin) dmin = dd; }
        const h = B && B.W && B.W.hab.get(vid), K = B ? B.Kof(vid) : null;
        const ev = bv(vid), inf = inflow.get(e) || {};
        const cum = { born: ev.born, starve: ev.starve, hunt: ev.hunt, seen: ev.seen, dayHunt: ev.dayHunt, got: vil._t1195Got || 0, hd: hunterDays.get(vil.name) || 0, fd, harv, inf: Object.assign({}, inf) };
        const pv = vprev.get(vil.name) || { born: 0, starve: 0, hunt: 0, seen: 0, dayHunt: 0, got: 0, hd: 0, fd: 0, harv: 0, inf: {} };
        const infW = {}; for (const k of PATHS) { const x = (inf[k] || 0) - (pv.inf[k] || 0); if (x) infW[k.replace('ToGranary', '')] = +x.toFixed(1); }
        vrows.push({ d: day, name: vil.name, id: vid, pop: vp, bodies, hunters: hu, jobs: vj, beast: bo.n, sp: bo.sp, near20, dmin, K: K == null ? null : +K.toFixed(1), K0: h ? +h.K0.toFixed(1) : null, N0: h ? h.N0 : null,
          bornW: cum.born - pv.born, starveW: cum.starve - pv.starve, huntDieW: cum.hunt - pv.hunt, seenDieW: cum.seen - pv.seen, dayHuntW: cum.dayHunt - pv.dayHunt, gotW: cum.got - pv.got, hunterDaysW: cum.hd - pv.hd,
          fdW: fd - pv.fd, harvW: +(harv - pv.harv).toFixed(1), fe: +fe.toFixed(1), inW: infW });
        vprev.set(vil.name, cum);
      }
      for (const r of vrows) fs.appendFileSync(VWJ, JSON.stringify(r) + '\n');
      let bst = null; try { bst = B ? B.stat() : null; } catch (e) {}
      let t1393 = null; try { t1393 = WL && WL.t1393Stat ? WL.t1393Stat() : null; } catch (e) {}
      const w = { d: day, pop, fdCum: fdAll, granaryFE: +feAll.toFixed(1), harvCum: +harvAll.toFixed(1), hunters, jobs, beast: bst ? { alive: bst.alive, by: bst.by, st: bst.st, cells: bst.cells } : null,
        h1195: cp(S.h), s1331: S.b ? { huntKill: S.b.huntKill, breed: S.b.breed, starve: S.b.starve, gangKill: S.b.gangKill, resettle: S.b.resettle, mig: S.b.mig, migBodies: S.b.migBodies } : null,
        t1393: t1393 ? { wake: t1393.wake, hunt: t1393.hunt, seen: t1393.seen, cap: t1393.cap, cut: t1393.cut, huntMin: t1393.huntMin, own: t1393.own, ownPeak: t1393.ownPeak, butch: t1393.butch, carcLost: t1393.carcLost, lost: t1393.lost } : null,
        capEnvSeenByZone: process.env.VILLAGE_NPC_CAP == null ? null : process.env.VILLAGE_NPC_CAP, cpu: +((process.cpuUsage().user + process.cpuUsage().system) / 1e6).toFixed(1) };
      fs.appendFileSync(WJ, JSON.stringify(w) + '\n');
      const fr = []; for (const vil of (st.villages || [])) { const e = vil.econ; if (!e) continue; const f = firstH.get(e); fr.push({ name: vil.name, firstHarvestDay: f ? f.day : null, cumBefore: f ? Object.fromEntries(Object.entries(f.cum).map(([k, x]) => [k.replace('ToGranary', ''), +x.toFixed(1)])) : null, cumNow: Object.fromEntries(Object.entries(inflow.get(e) || {}).map(([k, x]) => [k.replace('ToGranary', ''), +x.toFixed(1)])) }); }
      fs.writeFileSync(FJ, JSON.stringify({ day, villages: fr }));
    }
  }
  return r;
};
