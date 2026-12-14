'use strict';
// @harness-only  T1951 관찰기(읽기만 · 값 무변 · NODE_OPTIONS 맨 앞): ① 틱 시계(T1933 꼴 — zone.js 본 틱 setInterval 줄을 감싼다) ·
//   ② 원자 저장 시계(villages.js `_warSnapAtomicSave` 의 꾸림 · 메타 · DB 쓰기 ms · 메타 바이트 · checkpoint 여부 — 메모리 안 글자 덧붙임 · obspatch 꼴) ·
//   ③ econ 날마다 한 줄(T1951_OUT jsonl): 틱 수 · 합 · 최대(해 몫) · p99 · 200 ms 넘는 틱(그 틱 안 원자 저장) · 원자 저장 줄 · 사람 · 캐러밴 지문 ·
//   ④ T1951_KILL=<날>:<틱> — 그 날 들어 <틱> 번째 틱 끝에 SIGKILL(하루 한가운데 끊기) · 돌고 있는 원자 저장마다 V · 간격 위상을 `<OUT>.last.json` 에(다시 뜨기용) ·
//   ⑤ T1951_STW=1(덧 · 재기만) — 돌고 있는 원자 저장의 `t1340.st` 에서 걸음 캐시 사본을 뺀다(종료 저장 그대로).
const fs = require('fs'), Module = require('module'), crypto = require('crypto');
const OUT = process.env.T1951_OUT, LINE = +(process.env.T1951_LINE || 21330);
if (!OUT || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const KILL = (process.env.T1951_KILL || '').split(':').map(Number);
let VS = null, ZC = null, day = null, n = 0, sum = 0, mx = 0, mxPh = null, H = new Float64Array(2000), big = [], sv = [], tickN = 0, killDay = null, kTick = 0;
const find = () => { for (const k of Object.keys(require.cache)) { if (/server\/villages\.js$/.test(k)) VS = require.cache[k].exports; if (/server\/zone-config\.js$/.test(k)) ZC = require.cache[k].exports; } };
const ap = (o) => { try { fs.appendFileSync(OUT, JSON.stringify(o) + '\n'); } catch (e) {} };
function world() { try { if (!VS) find(); return VS && VS.__t1440.state().world; } catch (e) { return null; } }
function flush(why) {
  if (!n) return; let acc = 0, p99 = 0; for (let i = 0; i < H.length; i++) { acc += H[i]; if (acc >= n * 0.99) { p99 = i * 0.5; break; } }
  const W = world(); let pop = 0, car = null, nc = 0;
  try { for (const v of (W.villages || [])) pop += (v.npcs || []).length;
    const cs = (W.caravans || []).filter((c) => !c._done).map((c) => [c.id, c.state, c.from && c.from.name || c.from, c.to && c.to.name || c.to, c.res || c.resource || null, +(c.amt || c.amount || c.giveAmt || 0), c._returningRes || null, +(c._returningAmt || 0)]);
    nc = cs.length; car = crypto.createHash('sha1').update(JSON.stringify(cs)).digest('hex').slice(0, 12); } catch (e) {}
  ap({ d: day, why, n, sumS: +sum.toFixed(2), maxMs: +mx.toFixed(1), maxPh: mxPh, p99Ms: p99, big, sv, pop, nc, car, up: +process.uptime().toFixed(1) });
  n = 0; sum = 0; mx = 0; mxPh = null; H.fill(0); big = []; sv = [];
}
process.on('exit', () => flush('exit'));
globalThis.__t1951 = {
  sv(r) { sv.push(r); },
  last(V, dd) { if (!KILL[0]) return; const f = OUT + '.last.json', pf = OUT + '.phase.json', o = process.env.T745_PHASE_OUT;
    try { process.env.T745_PHASE_OUT = pf; if (globalThis.__t745Phase) globalThis.__t745Phase('t1951-save'); } finally { if (o === undefined) delete process.env.T745_PHASE_OUT; else process.env.T745_PHASE_OUT = o; }
    try { const P = JSON.parse(fs.readFileSync(pf, 'utf8')); fs.writeFileSync(f, JSON.stringify({ V, day: dd, at: V, phase: P.phase })); } catch (e) {} },
  si(f, ...rest) {
    return setInterval(function () {
      const t = process.uptime(), s0 = sv.length;
      if (process.env.T1961_ATOMIC === '1' && !globalThis.__t1961At) { for (const k of Object.keys(require.cache)) if (/server\/bandits\.js$/.test(k)) { require.cache[k].exports.t1544NeedsCheckpoint = () => true; globalThis.__t1961At = 1; } }   // ★T1961 — 원자 모드를 세워 돌고 있는 원자 저장을 만든다(probe 와 같은 꼴)
      try { return f.apply(this, arguments); } finally {
        const dt = (process.uptime() - t) * 1000; n++; tickN++; sum += dt / 1000; H[Math.min(1999, Math.floor(dt / 0.5))]++;
        let ph = null; if (dt > 200 || dt > mx) { try { if (!ZC) find(); ph = ZC ? +ZC.worldPhase(Date.now()).toFixed(3) : null; } catch (e) {} }
        if (dt > mx) { mx = dt; mxPh = ph; }
        if (dt > 200) big.push([+dt.toFixed(0), ph, sv.length - s0, +sv.slice(s0).reduce((a, r) => a + r[0] + r[1] + r[2], 0).toFixed(0)]);
        if ((tickN & 63) === 0 || KILL[0]) { const W = world(); const d = W && W.day; if (d != null) { if (day === null) day = d; else if (d !== day) { flush('day'); day = d; } } }
        if (KILL[0] && day === KILL[0]) { kTick++; if (kTick >= KILL[1]) { ap({ kill: true, day, kTick, V: Date.now(), ph }); process.kill(process.pid, 'SIGKILL'); } }
      }
    }, ...rest);
  },
};
const orig = Module.prototype._compile;
Module.prototype._compile = function (src, fn) {
  if (/server\/zone\.js$/.test(fn)) {
    const L = src.split('\n'); const ok = L[LINE - 1] === 'setInterval(() => {';
    if (ok) L[LINE - 1] = 'globalThis.__t1951.si(() => {';
    src = L.join('\n'); ap({ hook: 'zone', ok });
  }
  if (/server\/villages\.js$/.test(fn)) {
    const a = '    const meta = _t728Meta(checkpoint);\n    state.db.saveVillagesAndMeta(rows, state.zoneId, meta, state.world.day | 0);\n';
    const b = '  const rows = [], checkpoint = state._t1340Shut ? null : _t1340Ctx(Date.now()), previousContext = state._t1340C;\n';
    const c = 'o.st = _t1340PackObj(state, _T1340_SKEYS, C,';
    const okA = src.split(a).length === 2, okB = src.split(b).length === 2, okC = src.split(c).length === 2;
    src = src.replace(b, b + '  const _t1951T0 = process.uptime();\n');
    src = src.replace(a, '    const _t1951T1 = process.uptime(); const meta = _t728Meta(checkpoint); const _t1951T2 = process.uptime();\n' +
      '    state.db.saveVillagesAndMeta(rows, state.zoneId, meta, state.world.day | 0); const _t1951T3 = process.uptime();\n' +
      '    globalThis.__t1951.sv([+((_t1951T1 - _t1951T0) * 1000).toFixed(1), +((_t1951T2 - _t1951T1) * 1000).toFixed(1), +((_t1951T3 - _t1951T2) * 1000).toFixed(1), meta.length, checkpoint ? 1 : 0, Date.now()]);\n' +
      '    if (checkpoint) globalThis.__t1951.last(Date.now(), state.world.day | 0);\n');
    if (process.env.T1951_STW === '1') src = src.replace(c, "o.st = _t1340PackObj(state, checkpoint ? _T1340_SKEYS.filter((k) => k !== 'walkCache') : _T1340_SKEYS, C,");
    ap({ hook: 'villages', okA, okB, okC, stw: process.env.T1951_STW === '1' });
  }
  return orig.call(this, src, fn);
};
