// T2285 재기 훅(값 무변) — ① 세계 시각 못 박음(lib-epoch-pin · E2E_NOW_SHIFT_MS) ② 존: 곁일 현장 훑기 `_t2154Sites` 한 번(캐시 빗나감)마다 한 줄
//   sites.jsonl: abs · 마을 · j · day · ms · 칸(영토 · 고리) · 찾은 칸 · 그 안 청크 판 짓기(_ringBuild) 수 · ms · 고리 칸 셈(_t398Cells) ms · T2285 통계(있으면)
const path = require('path');
try { require(path.join(process.cwd(), 'scripts', 'lib-epoch-pin.js')); } catch (e) {}
if (process.argv.some((a) => /server[\/\\]zone\.js$/.test(a))) {
  const fs = require('fs'), Module = require('module'), OUT = '/home/user/t2285rc/cur/sites.jsonl';
  const now = () => performance.now();
  const G = global.__t85 = { rb: { n: 0, ms: 0 }, rc: { ms: 0 }, scan: 0, in: 0 };
  const c0 = Module.prototype._compile;
  const wrap = (src, fn, pre, post, bad) => { const a = `function ${fn}(`; if (src.split(a).length !== 2) { bad.push(fn); return src; }
    return src.replace(a, `function ${fn}(...__a) { ${pre} try { return ${fn}__o85(...__a); } finally { ${post} } }\nfunction ${fn}__o85(`); };
  Module.prototype._compile = function (src, f) {
    const bad = [];
    if (/[\\/]server[\\/]villages\.js$/.test(f)) {
      src = wrap(src, '_t2154Sites', 'const __t = performance.now(), __s = global.__t85.scan, __rb = global.__t85.rb.n, __rbm = global.__t85.rb.ms, __rc = global.__t85.rc.ms; global.__t85.in++; let __r;',
        'global.__t85.in--; if (global.__t85.scan !== __s) global.__t85.rec(__a, performance.now() - __t, global.__t85.rb.n - __rb, global.__t85.rb.ms - __rbm, global.__t85.rc.ms - __rc);', bad);
      { const a = '_t2154St.scan++;'; if (src.split(a).length === 2) src = src.replace(a, a + ' global.__t85.scan++;'); else bad.push('scan++'); }
      src = wrap(src, '_t398Cells', 'const __t = performance.now();', 'global.__t85.rc.ms += performance.now() - __t;', bad);
      fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.appendFileSync(OUT, JSON.stringify({ hooked: 'villages', bad }) + '\n');
    }
    if (/[\\/]server[\\/]zone\.js$/.test(f)) {
      src = wrap(src, '_ringBuild', 'const __t = performance.now();', 'global.__t85.rb.n++; global.__t85.rb.ms += performance.now() - __t;', bad);
      fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.appendFileSync(OUT, JSON.stringify({ hooked: 'zone', bad }) + '\n');
    }
    return c0.call(this, src, f);
  };
  let VV = null; const find = () => { if (VV) return VV; for (const k of Object.keys(require.cache)) if (/[\\/]server[\\/]villages\.js$/.test(k)) return (VV = require.cache[k].exports); return null; };
  G.rec = (a, ms, rbN, rbMs, rcMs) => { try { const [vil, j, day] = a; let ring = 0; try { const V = find(); } catch (e) {}
    const st = (find() && find().__t2285) ? find().__t2285() : null;
    fs.appendFileSync(OUT, JSON.stringify({ abs: Date.now(), v: vil && vil.name, j, day, ms: +ms.toFixed(2), terr: vil && vil._terrSet ? vil._terrSet.size : 0, ringXY: vil && vil._t398C && vil._t398C.xy ? vil._t398C.xy.length / 2 : 0,
      rbN, rbMs: +rbMs.toFixed(2), rcMs: +rcMs.toFixed(2), st }) + '\n'); } catch (e) {} };
  setInterval(() => { try { const V = find(); if (V && V.__t2285) fs.appendFileSync(OUT, JSON.stringify({ abs: Date.now(), st85: V.__t2285() }) + '\n'); } catch (e) {} }, 60000).unref();
}
