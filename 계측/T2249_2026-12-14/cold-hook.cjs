'use strict';
// T2246 재기(제품 0 · 값 무변): T2213 stat-hook(못 박은 시각 · 추위 셈 · T2176 저장 줄) + 추위 쓸기(`_t1861Sweep`) 틱마다 몸 수 · ms · 함수별 ms(포함)
//   존 글자를 메모리 안에서만 감싼다(이름 바꾸고 같은 이름 감싸개 — 몸 · 값 그대로). 30 ms 넘는 쓸기는 그 자리에서 한 줄 · 10초마다 누계 한 줄 → /root/t2103/cur/t2246.jsonl
require('/home/user/dist/계측/T2213_2026-12-13/stat-hook.cjs');
if (!/zone\.js$/.test(String(process.argv[1] || ''))) return;
const fs = require('fs'), Module = require('module'), OUT = '/root/t2103/cur/t2246.jsonl';
const W = (o) => { try { fs.appendFileSync(OUT, JSON.stringify(o) + '\n'); } catch (e) {} };
const hr = () => Number(process.hrtime.bigint()) / 1e6;
const G = globalThis.__T46 = { on: false, ms: {}, n: {}, sw: { n: 0, ms: 0, bodies: 0, hist: [0, 0, 0, 0, 0, 0] }, prevNow: 0,
  w(name, fn, self, a) { if (!G.on) return fn.apply(self, a); const t = hr(); try { return fn.apply(self, a); } finally { G.ms[name] = (G.ms[name] || 0) + hr() - t; G.n[name] = (G.n[name] || 0) + 1; } },
  beg() { G.on = true; G.snapMs = Object.assign({}, G.ms); G.snapN = Object.assign({}, G.n); return hr(); },
  end(t, now) { const ms = hr() - t; G.on = false; const S = G.sw; S.n++; S.ms += ms; const nb = (G.n.cold || 0) - (G.snapN.cold || 0); S.bodies += nb;
    S.hist[ms < 5 ? 0 : ms < 20 ? 1 : ms < 50 ? 2 : ms < 100 ? 3 : ms < 200 ? 4 : 5]++;
    if (ms >= 30) { const d = {}, c = {}; for (const k of Object.keys(G.ms)) { const x = G.ms[k] - (G.snapMs[k] || 0); if (x > 0.05) d[k] = +x.toFixed(2); const y = G.n[k] - (G.snapN[k] || 0); if (y) c[k] = y; }
      W({ big: 1, at: Date.now(), now, gap: now - G.prevNow, ms: +ms.toFixed(1), bodies: nb, d, c }); }
    G.prevNow = now; } };
const NAMES = ['_t1518NpcCold', '_t2128OutStep', '_t2128Env', 'villageShelterOf', 'windExposureOf', 'coverOf', 'isNearCampfire', 'isIndoorAt', '_t1867Indoor', '_t1565Phi', '_t2117Phi', '_t1438Roof', 'getEquippedEquipment', '_bodyDayPh', 'seasonColdNow', 'bodyNight', 'gameDayT', 'damagePlayer'];
const SHORT = { _t1518NpcCold: 'cold' };
const prev = Module._extensions['.js'];
Module._extensions['.js'] = function (m, f) {
  if (!/[\\/]server[\\/]zone\.js$/.test(f)) return prev(m, f);
  let s = fs.readFileSync(f, 'utf8'); const bad = [];
  const A = '  _t1861At = now;\n  for (const p of players.values()) _t1861Cold(p, now);\n}';
  if (s.split(A).length !== 2) bad.push('sweep'); else s = s.replace(A, '  _t1861At = now;\n  const __t = globalThis.__T46.beg(); for (const p of players.values()) _t1861Cold(p, now); globalThis.__T46.end(__t, now);\n}');
  for (const N of NAMES) { const k = 'function ' + N + '('; if (s.split(k).length !== 2) { bad.push(N); continue; }
    s = s.replace(k, 'function ' + N + '(...a) { return globalThis.__T46.w(' + JSON.stringify(SHORT[N] || N) + ', __o' + N + ', this, a); }\nfunction __o' + N + '('); }
  //   ★[T2249] 앞 팔(같은 나무 · 옛 메모 비움): T2249_OLD=1 이면 바닥 메모를 종전처럼 `buildings.ver` 로 통째 비운다(하네스 미끼 ver 와 같은 한 줄)
  if (process.env.T2249_OLD === '1') { const a = "  if (_t2002Memo.day !== day) { _t2002Memo.m.clear(); _t2002Memo.day = day; }", b = "  if (_t2002Memo.day !== day || _t2002Memo.ver !== buildings.ver) { _t2002Memo.m.clear(); _t2002Memo.day = day; _t2002Memo.ver = buildings.ver; }";
    if (s.split(a).length !== 2) bad.push('old'); else s = s.replace(a, b); }
  W({ hooked: f, bad, old: process.env.T2249_OLD === '1' });
  return m._compile(s, f);
};
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
let wrapped = false;
setInterval(() => {
  if (!wrapped) { const V = find(/[\\/]server[\\/]villages\.js$/), B = find(/[\\/]server[\\/]body\.js$/);
    if (V && B && V.t1518NpcColdStep && V.shelterAt) { for (const [o, k] of [[V, 't1518NpcColdStep'], [V, 'shelterAt'], [B, 'coldStep'], [B, 'hpDebtStep'], [B, 'takeHpDamage']]) { const fn = o[k]; o[k] = function (...a) { return G.w(k, fn, this, a); }; } wrapped = true; W({ wrapped: 1 }); } }
  let fm = null; try { const Z = process.mainModule && process.mainModule.exports; if (Z && Z.__t2002Bind) fm = Object.assign({}, Z.__t2002Bind()._t2002S); } catch (e) {}
  W({ at: Date.now(), fm, sw: G.sw, ms: Object.fromEntries(Object.entries(G.ms).map(([k, v]) => [k, +v.toFixed(1)])), n: G.n });
}, 10000).unref();
