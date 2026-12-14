// T2226 실제 시계 짝 판 훅(값 무변) — ① 세계 시각 못 박음(lib-epoch-pin · E2E_NOW_SHIFT_MS) ② 존: 고리 칸 훑기 `_t398Cells` · `_t1642StandScan` 한 번 ms(performance.now)
const path = require('path');
try { require(path.join(process.cwd(), 'scripts', 'lib-epoch-pin.js')); } catch (e) {}
if (process.argv.some((a) => /server[\/\\]zone\.js$/.test(a))) {
  const fs = require('fs'), Module = require('module'), OUT = '/home/user/t2226rc/cur/scan.jsonl';
  const S = { c: { n: 0, ms: 0, max: 0, slow: [] }, s: { n: 0, ms: 0, max: 0, slow: [] } };
  global.__t226s = (k, ms) => { const o = S[k]; o.n++; o.ms += ms; if (ms > o.max) o.max = ms; if (ms > 1 && o.slow.length < 400) o.slow.push([Date.now(), +ms.toFixed(2)]); };
  const c0 = Module.prototype._compile;
  Module.prototype._compile = function (src, f) {
    if (/[\\/]server[\\/]villages\.js$/.test(f)) {
      { const a = 'function _t2154Step(vil, npc, now, day, job) {'; if (src.split(a).length === 2) src = src.replace(a, a + ' if (global.__t226b) global.__t226b(vil, npc, job, day, now);'); }
      for (const [fn, k] of [['_t398Cells', 'c'], ['_t1642StandScan', 's']]) {
        const a = `function ${fn}(`; if (src.split(a).length === 2) src = src.replace(a, `function ${fn}(...__a) { const __t = performance.now(); try { return ${fn}__o(...__a); } finally { global.__t226s('${k}', performance.now() - __t); } }\nfunction ${fn}__o(`);
        else fs.appendFileSync(OUT, JSON.stringify({ miss: fn }) + '\n');
      }
    }
    if (/[\\/]server[\\/]zone\.js$/.test(f)) {   // T2245: 밖 몸 수(분마다 · 다른 몸 수) — `_t1518NpcCold` 밖 갈래 머리
      const a = 'if (!_t1518IndoorFn(p)) { if (S) S.outdoor++;'; if (src.split(a).length === 2) src = src.replace(a, a + ' if (global.__t245o) global.__t245o(p);'); else fs.appendFileSync(OUT, JSON.stringify({ miss: 'outdoor' }) + '\n');
    }
    return c0.call(this, src, f);
  };
  const BM = new Map(); global.__t226b = (vil, npc, job, day, now) => { if (!/^(광산4|어촌1)$/.test(vil.name)) return; const S = npc._t2154; BM.set(npc.pid, { v: vil.name, job, day, now, at: [Math.round(npc.x / 32), Math.round(npc.y / 32)], site: S && S.site ? [S.site.cx, S.site.cy] : null, skip: S && S.skip ? S.skip.size : 0, b: npc.behavior, n: ((BM.get(npc.pid) || {}).n || 0) + 1 }); };
  const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
  const PV = '/home/user/t2226rc/cur/probe.jsonl';
  setInterval(() => { try { const VV = find(/[\\/]server[\\/]villages\.js$/); if (!VV || !VV.__t1551 || !VV._t2154Probe) return; const st = VV.__t1551.st(); if (!st || !st.ready) return;
    const day = st.world && st.world.day; const out = { abs: Date.now(), day, v: {} };
    for (const x of st.villages || []) { if (!/^(광산4|어촌1)$/.test(x.name)) continue; let L = []; try { L = VV._t2154Probe.sites(x, 'lumberjack', day) || []; } catch (e) { L = ['err ' + e.message]; }
      let bud = null; try { bud = VV._t2154Probe.budget(x, day); } catch (e) { bud = 'err'; }
      const ds = L.filter((c) => c && c.x != null).map((c) => Math.round(Math.hypot(c.cx - x.ccx, c.cy - x.ccy))).sort((p, q) => p - q);
      const bodies = [...BM.values()].filter((b) => b.v === x.name);
      out.v[x.name] = { sites: L.length, near: ds.slice(0, 3), far: ds[ds.length - 1], bud, bodies }; }
    fs.appendFileSync(PV, JSON.stringify(out) + '\n'); } catch (e) { try { fs.appendFileSync(PV, JSON.stringify({ err: String(e && e.message) }) + '\n'); } catch (e2) {} } }, 30000).unref();
  let OS = new Set(), ON = 0; global.__t245o = (p) => { ON++; OS.add(p); };
  setInterval(() => { try { fs.mkdirSync(path.dirname(OUT), { recursive: true }); let st2154 = null; try { const VV = find(/[\\/]server[\\/]villages\.js$/); st2154 = VV && VV.t2154Stat ? VV.t2154Stat() : null; if (st2154) st2154 = { walk: st2154.walk, take: st2154.take, unreach: st2154.unreach, reachWait: st2154.reachWait, none: st2154.none, wood: st2154.wood }; } catch (e) {}
    fs.appendFileSync(OUT, JSON.stringify({ abs: Date.now(), S, out: { bodies: OS.size, calls: ON }, st2154 }) + '\n'); OS = new Set(); ON = 0; for (const o of Object.values(S)) o.slow = []; } catch (e) {} }, 60000).unref();
}
