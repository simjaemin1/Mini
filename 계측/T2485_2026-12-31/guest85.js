// [T2485 · T2477 guest77 사본 + 들어오는 때 T85_AT(초) · 하루의 어디서 시작 T85_WANT · 첫 화면까지 ms]
// [T2477] 손님 판틀 guest98(T2470) 글자를 읽어 다섯 자리만 바꿔 돌린다 — 그림을 안 그림(그리기 부름만 빈 손 · 셈 · HUD 틱 100 ms · 물음은 제품 그대로) · 들어오는 틈 2초 · 화면 찍기 0
//   그리기를 뺀 까닭: 상자 하나에서 화면 열둘을 그리면 CPU 가 모자라 화면이 묻는 박자가 느려진다. 존은 0번 코어에 혼자(zone77.js), 화면은 1 ~ 3번.
'use strict';
const fs = require('fs'), path = require('path'), M = require('module'), F = path.join(__dirname, '..', 'T2470_2026-12-30', 'guest98.js'); let s = fs.readFileSync(F, 'utf8');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error('자리 ' + (s.split(a).length - 1) + ': ' + a.slice(0, 60)); s = s.replace(a, () => b); };
rep('await sleep(gi * 5000);', `await pg.addInitScript(() => { const P = CanvasRenderingContext2D.prototype; for (const k of ['drawImage', 'fill', 'stroke', 'fillRect', 'strokeRect', 'fillText', 'strokeText']) { const o = P[k]; P[k] = function () { if (this.canvas && this.canvas.id === 'canvas') return; return o.apply(this, arguments); }; }
  const g0 = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t) { return /webgl/.test(t) ? null : g0.apply(this, arguments); };
  window.requestAnimationFrame = (cb) => setTimeout(() => cb(performance.now()), +'${process.env.T77_RAF || 200}'); window.cancelAnimationFrame = clearTimeout; }); await sleep((process.env.T85_AT ? +process.env.T85_AT.split(',')[gi] : gi * 2) * 1000);`);
rep("const snap = async (why) => {", "const snap = async (why) => { if (process.env.T77_SNAP !== '1') return;");
rep("console.log('@@done'", "console.log('@@ren', JSON.stringify(out.guests.map((g) => g.cmp && [g.vname, g.cmp.ren, g.errs && g.errs.length])));console.log('@@done'");
rep("want = PH === 'night' ? SUNSET + 0.06 : 0.22", "want = +(process.env.T85_WANT || 0.22)");
rep("const w = await FX.waitInWorld(pg);", "const _t85 = Date.now(); const w = await FX.waitInWorld(pg); R.inMs = Date.now() - _t85; console.log('@@in', gi, vname, R.inMs);");
rep('pg.fill(\'#name\', `t2173${PH[0]}${gi}`)', 'pg.fill(\'#name\', `t2173${PH[0]}${gi}`)');
const m = new M(F, module); m.filename = F; m.paths = M._nodeModulePaths(path.dirname(F)); m._compile(s, F);
