// T2124 마디 관찰기(T2064 obs64 를 넓힘: 몸 id 로 출생 · 옮겨 옴 · 도구 0 마을-날 · 읽기만)
// T2064 마디 관찰기 — 100날 마디 판(t1308)용 · 제품 무변 · 마디마다 OUT.b<첫 날>.json
// 날마다: 출생 문 갈래(열림 dP>0 / 집 문 gated / K 문 N≥K / 그 밖) 마을-날 · 곳간 0 마을-날 · 굶어 죽음 날
// 10날마다(+365): 마을별 N · 주거 · hcap · 나무 · 곳간 · 직업 수 · 누계(굶어 · 늙어 · 싸움 · 모든 죽음 · 떠남)
const Module = require('module'), _c = Module.prototype._compile, fs = require('fs');
const OUT = process.env.T2124_OUT || '/tmp/t2124/obs';
let first = null, curDay = -1; const G = {}, Z = {}, M = {}, FD = {}; const FD0 = {}; const PP = {};
const WHO = new Map(); const B = {}, MV = {}, T0 = {}, CUM = {};   // 몸 id → 마을 이름 · 날마다 출생 · 옮겨 옴 · 도구 0 마을-날 · 마을 누계 {born, in, out}
const w = () => { if (first == null) return; try { fs.writeFileSync(OUT + '.b' + first + '.json', JSON.stringify({ first, last: curDay, G, Z, M, FD, PP, B, MV, T0, CUM })); } catch (e) {} };
global.__t64Day = (V, d) => { if (first == null) first = d; curDay = d; const E = global.__t64E || {};
  const g = G[d] || (G[d] = { open: 0, house: 0, K: 0, other: 0, empty: 0 }); let __p = 0; for (const v of V) __p += (v.npcs || []).length; PP[d] = __p;
  for (const v of V) { const N = (v.npcs || []).length; if (N === 0) { g.empty++; FD0[v.name] = v._fdDeadTot || 0; continue; }
    const dd = v._dpDebug || {}; if (dd.dP > 0) g.open++; else if (dd.gated) g.house++; else if (dd.K != null && N >= dd.K) g.K++; else g.other++;
    let fe = null; try { fe = E.totalFoodEquivalent(v); } catch (e) {} if (fe != null && fe < 1) Z[d] = (Z[d] || 0) + 1;
    const fd = v._fdDeadTot || 0; if (FD0[v.name] != null && fd > FD0[v.name]) FD[d] = (FD[d] || 0) + (fd - FD0[v.name]); FD0[v.name] = fd; }
  { const seenNow = new Map(); let born = 0, mv = 0;
    for (const v of V) for (const n of (v.npcs || [])) { const id = n && n.id; if (id == null) continue; seenNow.set(id, v.name); const was = WHO.get(id);
      if (WHO.size && was === undefined && d !== first) { born++; const c = CUM[v.name] || (CUM[v.name] = { born: 0, in: 0, out: 0, from: {} }); c.born++; }
      else if (was !== undefined && was !== v.name) { mv++; const c = CUM[v.name] || (CUM[v.name] = { born: 0, in: 0, out: 0, from: {} }); c.in++; c.from[was] = (c.from[was] || 0) + 1; const o = CUM[was] || (CUM[was] = { born: 0, in: 0, out: 0, from: {} }); o.out++; } }
    for (const [id, nm] of seenNow) WHO.set(id, nm); if (d !== first) { B[d] = born; MV[d] = mv; }
    let t0 = 0; for (const v of V) if ((v.npcs || []).length > 0 && !((v.storage && v.storage.tool) >= 0.5)) t0++; T0[d] = t0; }
  if (d % 10 === 0 || d === 365) { const R = {}; for (const v of V) { let hc = null, fe = null; try { hc = E.t1373Hcap(v); } catch (e) {} try { fe = E.totalFoodEquivalent(v); } catch (e) {}
      R[v.name] = { N: (v.npcs || []).length, h: +(+v.housing || 0).toFixed(1), hc: hc == null || hc === Infinity ? null : +hc.toFixed(1), K: v._dpDebug ? v._dpDebug.K : null, wd: +(+(v.storage && v.storage.wood) || 0).toFixed(1), fe: fe == null ? null : +fe.toFixed(0),
        c: Object.assign({}, v.counts || {}), fd: v._fdDeadTot || 0, nat: v._natDeadTot || 0, war: v._warDeadTot || 0, dead: v._deadTot || 0, emig: v._emigTot || 0 }; }
    M[d] = R; w(); } };
Module.prototype._compile = function (content, filename) {
  if (/sim\/economy-sim\.js$/.test(filename)) content += `\n;global.__t64E = { totalFoodEquivalent, t1373Hcap };\n`;
  if (/server\/villages\.js$/.test(filename)) content += `
;{ let __ld = -1; const __o = module.exports.onGameTick; if (__o) module.exports.onGameTick = function () { const r = __o.apply(this, arguments); try { const d = state.world ? state.world.day | 0 : -1; if (d !== __ld) { __ld = d; global.__t64Day(state.world.villages, d); } } catch (e) { try { require('fs').writeFileSync(${JSON.stringify(OUT)} + '.err', String(e && e.stack)); } catch (e2) {} } return r; }; }
`;
  return _c.call(this, content, filename);
};
process.on('exit', w);
