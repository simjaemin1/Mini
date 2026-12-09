// T1959 덧 — 고친 쌍이 어느 날 · 어느 문에서 오나(마을 터 고르기 · 존 줄) ↔ 그날 마을 건물 · 땅 칸 수
const Module = require('module'), _c = Module.prototype._compile;
const OUT = process.env.T1959_BURST_OUT || '/tmp/t1959/burst.json';
Module.prototype._compile = function (content, filename) {
  if (/server\/villages\.js$/.test(filename)) {
    const a = "function _t1440ApplyOne(job, key, pts, old) {";
    const b = "function _t1440SiteCloses(x0, y0, x1, y1) {";
    if (content.indexOf(a) < 0 || content.indexOf(b) < 0) throw new Error('burst-hook');
    content = content.replace(a, a + " try { const __d = (state.world && state.world.day) | 0, __B = global.__B || (global.__B = {}); const r = __B[__d] || (__B[__d] = { site: 0, zone: 0, siteJobs: new Set(), zoneJobs: new Set(), siteCalls: 0, siteProt: 0 }); const w = job.meta && job.meta.npc ? 'site' : 'zone'; if (pts) r[w]++; r[w + 'Jobs'].add(job); } catch (e) {}");
    content = content.replace(b, b + " try { const __d = (state.world && state.world.day) | 0, __B = global.__B || (global.__B = {}); const r = __B[__d] || (__B[__d] = { site: 0, zone: 0, siteJobs: new Set(), zoneJobs: new Set(), siteCalls: 0, siteProt: 0 }); r.siteCalls++; } catch (e) {}");
    content += `
;{ const __fs = require('fs'); const __snap = () => { let vb = 0, terr = 0; for (const v of state.villages || []) { vb += (v.buildings && v.buildings.length) | 0; terr += (v.territory && (v.territory.size || v.territory.length)) | 0; } return { vb, terr }; };
  let __ld = -1; const __S = {};
  const __w = () => { try { const o = {}; for (const [d, r] of Object.entries(global.__B || {})) o[d] = { site: r.site, zone: r.zone, siteJobs: r.siteJobs.size, zoneJobs: r.zoneJobs.size, siteCalls: r.siteCalls }; __fs.writeFileSync(${JSON.stringify(OUT)} + '.' + process.pid, JSON.stringify({ apply: o, snap: __S })); } catch (e) {} };
  const __o = module.exports.onGameTick; if (__o) module.exports.onGameTick = function () { const r = __o.apply(this, arguments); const d = state.world ? state.world.day | 0 : -1; if (d !== __ld) { __ld = d; __S[d] = __snap(); __w(); } return r; };
  process.on('exit', __w); }
`;
  }
  return _c.call(this, content, filename);
};
