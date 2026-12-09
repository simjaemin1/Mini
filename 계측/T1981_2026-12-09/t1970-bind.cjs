'use strict';
// @harness-only T1970 관찰기(읽기만 · 값 무변 — T1970_SKIP 팔만 그 이름의 꺼내기를 null 로): villages.js `t742Bind` 에 걸린 묶음마다
//   꺼내기(get) 부를 때 checkpoint 여부 · ms · 칸 수 · JSON 바이트(Map · Set 은 배열로) · 넣기(set) ms 를 T1970_OUT jsonl 에 한 줄씩.
const fs = require('fs'), Module = require('module');
const OUT = process.env.T1970_OUT;
if (!OUT || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const SKIP = new Set((process.env.T1970_SKIP || '').split(',').filter(Boolean));
const ap = (o) => { try { fs.appendFileSync(OUT, JSON.stringify(o) + '\n'); } catch (e) {} };
const rep = (k, v) => (v instanceof Map ? [...v] : v instanceof Set ? [...v] : v);
const cnt = (v) => (v == null ? 0 : Array.isArray(v) ? v.length : v instanceof Map || v instanceof Set ? v.size : typeof v === 'object' ? Object.keys(v).length : typeof v === 'string' ? -v.length : 1);
let VS = null;
const day = () => { try { if (!VS) for (const k of Object.keys(require.cache)) if (/server\/villages\.js$/.test(k)) VS = require.cache[k].exports; return VS.__t1440.state().world.day; } catch (e) { return null; } };
const REG = new Map(); let nextTick = false, tickN = 0;
const crypto = require('crypto');
function probe(tag) {
  const row = { k: 'p', tag, d: day(), V: Date.now(), b: {} };
  globalThis.__t1970F = true;
  try { for (const [n, get] of REG) { if (n === 'zone.t1372SS' || n.startsWith('vil.') || n.startsWith('world.') || n.startsWith('villages.') || n.startsWith('bandits.')) continue;
    let v = null; try { v = get(true); } catch (e) { v = { err: e.message }; }
    let j = ''; try { j = v == null ? '' : JSON.stringify(v, rep); } catch (e) { j = 'ERR'; }
    row.b[n] = [j.length, crypto.createHash('sha1').update(j).digest('hex').slice(0, 12), cnt(v)].concat(j.length <= 60 ? [j] : []); } } finally { globalThis.__t1970F = false; }
  ap(row);
  if (globalThis.__t1981) try { globalThis.__t1981.snap(tag); } catch (e) {}
}
globalThis.__t1970 = {
  wrap(name, get, set) {
    REG.set(name, get);
    const g = function (checkpoint) {
      if (SKIP.has(name)) { ap({ k: 'g', n: name, d: day(), c: checkpoint ? 1 : 0, skip: 1, V: Date.now() }); return null; }
      const t0 = process.uptime(); const v = get.apply(this, arguments); const t1 = process.uptime();
      let b = 0; try { b = v == null ? 0 : JSON.stringify(v, rep).length; } catch (e) { b = -1; } const t2 = process.uptime();
      ap({ k: 'g', n: name, d: day(), c: checkpoint ? 1 : 0, ms: +((t1 - t0) * 1000).toFixed(3), sms: +((t2 - t1) * 1000).toFixed(3), cnt: cnt(v), b, V: Date.now() });
      if (name === 'zone.tickN' && checkpoint && process.env.T1970_PROBE === '1') { probe('cp'); nextTick = true; }
      return v;
    };
    const s = function (v) {
      const t0 = process.uptime(); try { return set.apply(this, arguments); } finally { ap({ k: 's', n: name, d: day(), ms: +((process.uptime() - t0) * 1000).toFixed(3), cnt: cnt(v), V: Date.now() }); }
    };
    return [g, s];
  },
};
if (globalThis.__t1951 && process.env.T1970_PROBE === '1') { const si0 = globalThis.__t1951.si;
  globalThis.__t1951.si = function (f, ...rest) { return si0.call(this, function () { try { return f.apply(this, arguments); } finally { tickN++; if (tickN === 1) probe('tick1'); if (nextTick) { nextTick = false; probe('cpn'); } } }, ...rest); }; }
const orig = Module.prototype._compile;
Module.prototype._compile = function (src, fn) {
  if (/server\/villages\.js$/.test(fn)) {
    const a = 'function t742Bind(name, get, set) {\n';
    const ok = src.split(a).length === 2;
    src = src.replace(a, a + '  if (globalThis.__t1970) { const _w = globalThis.__t1970.wrap(name, get, set); get = _w[0]; set = _w[1]; }\n');
    ap({ hook: 'villages-t1970', ok });
  }
  if (/server\/zone\.js$/.test(fn) && process.env.T1970_PROBE === '1') {
    let nrep = 0; src = src.split('\n').map((L) => { if (!L.includes("t742Bind('zone.")) return L; const a = L;
      L = L.replace('() => (shuttingDown ? ', '() => ((shuttingDown || globalThis.__t1970F) ? ').replace('() => (shuttingDown && Number', '() => ((shuttingDown || globalThis.__t1970F) && Number');
      if (L !== a) nrep++; return L; }).join('\n');
    ap({ hook: 'zone-t1970', nrep });
  }
  return orig.call(this, src, fn);
};
