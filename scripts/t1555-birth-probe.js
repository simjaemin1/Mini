// (@regress 없음 — 러너 밖 · T1555 재는 자 · 제품 무변 · 프리로드로만 실린다)
// === scripts/t1555-birth-probe.js — 곳간 띠(날)별 마을-날 · 새로 난 사람 · 마을별 인구 꼭짓점 · 사라진 날 ==========
//   쓰는 법: `NODE_OPTIONS="--require $PWD/scripts/t1555-birth-probe.js" T1555_PROBE_OUT=<파일.json> node scripts/t17-metrics.js 800 1020`
//            (`t1545-gate-probe.js` 와 같이 `--require` 를 둘 실어도 된다 — 이 자는 `const N_pop` 줄 앞에 한 줄만 끼우고 줄은 그대로 둔다)
//   잰 자리: 마을 하루 틱의 직업 전환 자리(그날 출생은 이미 끝난 뒤 · 마을마다 하루 한 번). 값 읽기만 — 세계 무변.
//   새로 난 사람 = 그 마을에서 **처음 보인** 사람 ID(이주로 든 사람도 센다 — 판 셋 같은 잣대) → 그날 곳간 띠(날 = 식량 등가 ÷ 사람)에 넣는다.
//   띠: 10일치 밑 · 10 ~ 30 · 30 ~ 90 · 90 넘게.
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module');
if (!process.env.T1555_PROBE_OUT) return;
const OUT = process.env.T1555_PROBE_OUT;
const BANDS = [[0, 10], [10, 30], [30, 90], [90, Infinity]];
const rec = { vd: 0, births: 0, lastDay: 0, bands: BANDS.map((b) => ({ lo: b[0], hi: b[1] === Infinity ? null : b[1], vd: 0, births: 0, n: 0 })), vil: {} };
const seen = new Map();
globalThis.__t1555b = function (v, day, fe) {
  const N = v.npcs.length; let S = seen.get(v.name); if (!S) { S = new Set(); seen.set(v.name, S); }
  let nb = 0; for (const p of v.npcs) { const k = p.id != null ? p.id : p.name; if (!S.has(k)) { S.add(k); nb++; } }
  const first = S.size === nb;   // 이 마을을 처음 본 날 — 첫 사람들은 출생이 아니다
  if (first) nb = 0;
  if (day > rec.lastDay) rec.lastDay = day;
  const R = rec.vil[v.name] || (rec.vil[v.name] = { peak: 0, peakDay: 0, end: 0, lastAlive: 0, births: 0, first: day });
  R.end = N; if (N > R.peak) { R.peak = N; R.peakDay = day; } if (N > 0) R.lastAlive = day; R.births += nb;
  if (!N) return;
  rec.vd++; rec.births += nb;
  const d = fe / N;
  for (let i = 0; i < BANDS.length; i++) if (d >= BANDS[i][0] && d < BANDS[i][1]) { const B = rec.bands[i]; B.vd++; B.births += nb; B.n += N; }
};
const SIM = path.join('sim', 'economy-sim.js');
const _c = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  if (filename.endsWith(SIM)) {
    const A = '  const N_pop = v.npcs.length;\n';
    if (content.split(A).length - 1 === 1) content = content.replace(A, '  globalThis.__t1555b && globalThis.__t1555b(v, day, totalFoodEquivalent(v));\n' + A);
    else rec.err = '끼울 자리 ' + (content.split(A).length - 1) + '곳';
  }
  return _c.call(this, content, filename);
};
process.on('exit', () => { if (!rec.vd) return; try { rec.end = true; fs.writeFileSync(OUT, JSON.stringify(rec)); } catch (e) {} });
