// [T2480] node buildprobe.js <세계 db> — 켠 겨울 세계 존 하나를 띄워 마을마다 마을 창 자료(`VillageView.build`)를 끔 → 켬 → 켬 → 끔으로 짓는다. 걸린 ms 와 글자가 같은지
'use strict';
const path = require('path'), fs = require('fs'), M = require('module'), ROOT = path.join(__dirname, '..', '..'), ZF = path.join(ROOT, 'server/zone.js'), TF = path.join(ROOT, 'server/trade.js'), DB = '/tmp/t2480-probe.db';
require(path.join(ROOT, 'scripts/lib-port')).noCentral(); fs.copyFileSync(process.argv[2], DB);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: '39480', DB_PATH: DB, ENABLE_VILLAGES: '1', T2261_BERRY_SEASON: '1', ENABLE_BANDITS: '0', ENABLE_WILDLIFE: '0', T1517_WAR_SNAP: '0' });
const c0 = M.prototype._compile; M.prototype._compile = function (s, f) { if (f === ZF || f === TF) s += '\nmodule.exports.__e80 = (q) => eval(q);'; return c0.call(this, s, f); };
const log = console.log; console.log = console.warn = () => {};
const Z = require(ZF), E = Z.__e80, T = require(TF).__e80, V = require(path.join(ROOT, 'server/village-view.js'));
setTimeout(() => {
  E('SimVillages.onGameTick = () => {}'); const L = E('SimVillages.clientVillages()'), R = [], ms = (f) => { const h = process.hrtime(), r = f(), e = process.hrtime(h); return [e[0] * 1e3 + e[1] / 1e6, r]; };
  const inv = { wood: 5, stone: 3, crucian: 4, meat_raw: 2, berry: 6 }; let bad = 0;
  const one = (v, on) => { T(on ? '_t2480Live = true; _t2480Same = false' : '_t2480Live = false; _t2480Same = false'); const p = { pid: 'x', playerId: 'x', name: 'x', x: v.cx * 32 + 16, y: v.cy * 32 + 16, inventory: Object.assign({}, inv), hp: 100 }; const [t, r] = ms(() => V.build(p, v.id, 'wood', {})); return [t, JSON.stringify(r)]; };
  for (const v of L) { const a = one(v, 0), b = one(v, 1), c = one(v, 1), d = one(v, 0); const same = a[1] === b[1] && b[1] === c[1] && c[1] === d[1]; if (!same) bad++; R.push([v.name, a[0], b[0], c[0], d[0], a[1].length]); }
  const q = (k) => { const s = R.map((r) => r[k]).sort((x, y) => x - y); return `가운데 ${s[s.length >> 1].toFixed(1)} · 90% ${s[Math.floor(s.length * .9)].toFixed(1)} · 최대 ${s[s.length - 1].toFixed(1)}`; };
  log(`마을 ${R.length} · 글자 다름 ${bad} · 글자 수 ${R[0][5]}`); log('끔 ' + q(1)); log('켬 ' + q(2)); log('켬 ' + q(3)); log('끔 ' + q(4)); log(R.slice(0, 3).map((r) => r.join(' ')).join('\n'));
  if (process.env.PROF) { const I = require('inspector'), S = new I.Session(); S.connect(); S.post('Profiler.enable'); S.post('Profiler.setSamplingInterval', { interval: 200 }); S.post('Profiler.start'); for (const v of L) one(v, 1); S.post('Profiler.stop', (e, r) => { fs.mkdirSync('/tmp/bp', { recursive: true }); fs.writeFileSync('/tmp/bp/prof.json', JSON.stringify(r.profile)); process.exit(0); }); } else process.exit(0);
}, 12000);
