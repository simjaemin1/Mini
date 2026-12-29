// T2446 — 「지금 할 일」 칸이 상한 · 시든 붕어(피라미 · 쏘가리)에 하는 말을 잉어와 견줌(제품 글자 · vm · test-t2399 의 손님 틀을 그대로 빌림)
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..'), T = path.join(ROOT, 'scripts/test-t2399-fish-pile.js');
let s = fs.readFileSync(T, 'utf8'); const i = s.indexOf('  const fix = base;'), j = s.indexOf('\n}\n', i);
s = s.slice(0, i) + '  return { base, plan, Cx, me };\n}\nmodule.exports = { clientRun, LSRC, CR, FX, KO };\n'; void j;
const Module = require('module'), m = new Module(T, module); m.filename = T; m.paths = Module._nodeModulePaths(path.dirname(T)); m._compile(s, T);
const { clientRun, LSRC, FX } = m.exports, { base, plan, Cx, me } = clientRun(LSRC), vm = require('vm');
const P = fs.readFileSync(path.join(ROOT, 'public/client/50-i-panel.js'), 'utf8'), a = P.indexOf('  function cookSpoiled('); vm.runInContext(P.slice(a, P.indexOf('\n  }\n', a) + 4), Cx); Cx.uiCfg.cookTox = 1;
const KO = { crucian: '붕어', carp: '잉어', minnow: '피라미', mandarin: '쏘가리' };
const L = { fresh: [{ n: 3, stage: 'fresh', fresh: 0.9, day: 2 }], wilt: [{ n: 3, stage: 'wilt', fresh: 0.3, day: 1 }], spoiled: [{ n: 3, stage: 'spoiled', fresh: 0, day: 0 }], mix: [{ n: 2, stage: 'spoiled', fresh: 0, day: 0 }, { n: 3, stage: 'fresh', fresh: 0.9, day: 2 }], back: [{ n: 3, stage: 'fresh', fresh: 0.9, day: 1 }, { n: 1, stage: 'spoiled', fresh: 0, day: 2 }] };
const bare = { fresh: 1 }; void bare;
const S = { '배고픔2 불곁': { st: 2, H: 26, cookHere: true }, '배고픔3 불곁': { st: 3, H: 6, cookHere: true }, '배고픔2 물가': { st: 2, H: 26 }, '배고픔1 집': { st: 1, H: 45, homeOwn: true, winterOff: false, greet: { vid: 1, lines: ['', ''], quest: null }, myFire: { x: me.x + 32, y: me.y, lit: true }, lineCut: () => false, cookHere: true },
  '배고픔2 낚시 못함': { st: 2, H: 26, fishWater: () => null, recipes: {}, tools: [], held: null, cookHere: true }, '부탁(생선)': { st: 0, H: 80, greet: { vid: 1, lines: ['', ''], quest: { item: 'fish', remain: 1, rewItem: 'wood', rewQty: 5 } } }, '날것도 먹는 표(배고픔3)': { st: 3, H: 6, rawfx: 1 } };
const ro = (t) => t.replace(/붕어|잉어|피라미|쏘가리/g, '○').replace(/을\(를\)|를|을/g, '를'); let bad = 0;
for (const [sn, x] of Object.entries(S)) for (const [ln, lots] of Object.entries(L)) { const o = {};
  for (const k of Object.keys(KO)) { const n = lots.reduce((q, l) => q + l.n, 0), y = Object.assign({}, x, { bag: { [k]: n }, lots: { [k]: lots }, itemKo: (z) => KO[z] || (/^grilled_/.test(z) ? '구운 ' + (KO[z.slice(8)] || z) : z) }); if (x.rawfx) y.foodFx = Object.assign({}, FX, { [k]: { hunger: 2, hpDelta: -2 } }); delete y.rawfx; let r; try { r = plan(base(y)); } catch (e) { r = { item: 'ERR', t: e.message }; } o[k] = `${r.item} | ${r.t}`; }
  const same = ro(o.crucian) === ro(o.carp); if (!same) bad++; console.log(`[${sn} · ${ln}] 붕어 ${o.crucian.slice(0, 170)}${same ? '' : `\n     ★잉어 ${o.carp.slice(0, 170)}`}${ro(o.minnow) === ro(o.carp) ? '' : `\n     피라미 ${o.minnow.slice(0, 170)}`}`); }
console.log(`붕어 ≠ 잉어 ${bad}`);
