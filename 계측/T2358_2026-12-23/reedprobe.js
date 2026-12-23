'use strict';
// T2358 ㉤ 계측(제품 무변) — 농촌10 갈대 물음 하나가 받는 조각 · CPU · 칸 수(혼자 · 틱 몫 2 / 0.5 ms) · 무엇이 값인가(CPU 프로필)
//   쓰는 법: node reedprobe.js [--prof] [몫 ms …]
const path = require('path'), fs = require('fs'), os = require('os');
const ROOT = path.join(__dirname, '..', '..'), PROF = process.argv.includes('--prof');
const C = require(path.join(ROOT, 'server', 'zone-config'));
const TMP = path.join(os.tmpdir(), `t2358reed-${process.pid}.db`);
C.WORLD.worldEpoch = Math.round(Date.now() - 10.5 * C.WORLD.dayLengthMs);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(38000 + process.pid % 900), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
(async () => {
  const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const H = require(path.join(ROOT, 'server/zone.js')).__testBind(); console.log = _l;
  await new Promise((r) => setTimeout(r, 2500));
  const V = H.SimVillages.clientVillages();
  for (const nm of ['농촌10', '임업1', '어촌1']) {
    const v = V.find((q) => q.name === nm), x = v.cx * 32 + 16, y = v.cy * 32 + 16; H._t2182Wake(x, y);
    for (const b of (process.argv.slice(2).filter((q) => /^[\d.]+$/.test(q)).map(Number).concat([2, 0.5]))) {
      const got = [], g = { playerId: 'p' + nm + b, id: 'p', name: 'p', x, y, isNpc: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } };
      H.players.set('s' + nm + b, g);
      let ins = null; if (PROF && b === 2) { ins = new (require('inspector').Session)(); ins.connect(); ins.post('Profiler.enable'); ins.post('Profiler.start'); }
      H._t2262Ask(g, { kind: 'reed' }); const q = H._t2262Q[0]; if (!q) { _l(nm, '물음 안 듦', JSON.stringify(got)); continue; }
      const S1 = q.S; let t = 0, tFar = null; while (H._t2262Q.length && t < 2e5) { H._t2262Tick(b); t++; if (q.far && tFar == null) tFar = t; }
      const a = got.filter((m) => m.type === 'reach_hint').pop() || {};
      _l(`${nm} 몫 ${b}ms: 틱 ${t} = ${(t / 30).toFixed(1)}초(먼 찾기 시작 ${tFar == null ? '-' : (tFar / 30).toFixed(1)}초) · CPU ${Math.round(q.ms)}ms · 칸 ${S1.pops}+${q.far ? q.S.pops : 0} · 답 ${a.ok} ${a.steps}걸음 far=${!!a.far}`);
      if (ins) ins.post('Profiler.stop', (e, r) => { const self = {}; const dt = r.profile.timeDeltas; const id = {}; for (const n of r.profile.nodes) id[n.id] = n.callFrame.functionName || '(익명)' + n.callFrame.lineNumber; r.profile.samples.forEach((s, i) => { self[id[s]] = (self[id[s]] || 0) + dt[i]; }); _l('  ', Object.entries(self).sort((p, q) => q[1] - p[1]).slice(0, 14).map(([k, u]) => `${k} ${Math.round(u / 1000)}ms`).join(' · ')); });
      H.players.delete('s' + nm + b);
    }
  }
  fs.rmSync(TMP, { force: true }); process.exit(0);
})();
