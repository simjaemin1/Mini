// 문 로그 실험 훅(커밋 안 함 · 제품 무변) — 교역로 캐시에 쓰는 모든 자리를 부른 함수 이름 · 그때 다시 파기 문이 읽는 값 · 날마다 문 값 · Y_OUT
if (/server[\\/]zone\.js$/.test(process.argv[1] || '') && process.env.Y_OUT) {
  const fs = require('fs'), path = require('path'), Module = require('module'), _c = Module.prototype._compile;
  const ROOT = path.dirname(path.dirname(path.resolve(process.argv[1])));
  const VF = path.join(ROOT, 'server', 'villages.js');
  Module.prototype._compile = function (src, filename) {
    if (filename === VF) { src = src.replace('function _t1440SiteCloses(x0, y0, x1, y1) {', 'function _t1440SiteCloses(x0, y0, x1, y1) { const __r = _t1440SiteClosesO(x0, y0, x1, y1); try { global.__z2098 && global.__z2098([x0, y0, x1, y1], __r, _t1440SiteClosesO.__job); } catch (e) {} return __r; }\nfunction _t1440SiteClosesO(x0, y0, x1, y1) {').replace("const job = t1440Judge(RoadRule.pieceRect(x0, y0, x1, y1), { cls: 4, max: 2, early: true, npc: 1 });", "const job = _t1440SiteClosesO.__job = t1440Judge(RoadRule.pieceRect(x0, y0, x1, y1), { cls: 4, max: 2, early: true, npc: 1 });"); src += "\n;module.exports.__t2098 = { st(){ return state; } };\n"; }
    return _c.call(this, src, filename);
  };
  const FROM = +(process.env.Y_FROM || 95), seg = process.env.T577_RESUMED === '1' ? 'resumed' : 'first';
  const out = { seg, boot: null, sets: [], days: [] };
  const fp = (p) => { if (!p) return 0; let h = 0; const a = Array.isArray(p) ? p : (p.pts || []); for (let i = 0; i < a.length; i++) { const q = a[i]; const x = Array.isArray(q) ? q[0] * 7919 + q[1] : (q.x * 7919 + q.y); h = (h * 31 + x) | 0; } return h + ':' + a.length; };
  const doors = () => (new Error().stack.split('\n').slice(3, 12).map((l) => { const m = l.match(/at (\S+) \((.*?):(\d+)/); return m ? `${m[1]}@${path.basename(m[2])}:${m[3]}` : null; }).filter(Boolean)).join(' < ');
  const gate = (s) => { const RD = s.roads; return { g: RD && RD.coarseGen ? RD.coarseGen() : null, rg: s._routeRedigGen, rd: s._routeRedigDay, used: s._routeUsed ? s._routeUsed.size : null, usedK: s._routeUsed ? [...s._routeUsed].sort().join(',').length : null, q: s.routeRedigQ ? s.routeRedigQ.length : null, wq: s.routeWarmQ ? s.routeWarmQ.length : null, frozen: !!s._routeFrozenOn, boot: s._routeBootAt, warm: s._routeWarmAt, now: Date.now() }; };
  let S = null, wrapped = null, lastDay = -1;
  out.site = [];
  global.__z2098 = (rect, r, job) => { const d = S && S.world ? S.world.day : -1; if (d < FROM) return; out.site.push({ d, rect, r, v: job && job.verdict, res: job && job.res ? [...job.res.keys()] : null, cand: job && job.cand ? (job.cand.length || job.cand.size) : null, keys: job ? Object.keys(job).join(',') : null }); };
  const iv = setInterval(() => {
    if (!S) { let V = null; try { V = require.cache[VF] && require.cache[VF].exports; } catch (e) { return; } const s = V && V.__t2098 && V.__t2098.st(); if (!s || !s.ready || !s.world) return; S = s; out.boot = Object.assign({ d: s.world.day }, gate(s)); }
    const s = S;
    if (s.routeCache && s.routeCache !== wrapped) {
      const rc = s.routeCache, o = rc.set;
      rc.set = function (k, v) { const d = s.world ? s.world.day : -1; if (d >= FROM) { const before = fp(this.get(k)), after = fp(v); out.sets.push({ d, k, ch: before !== after, before, after, door: doors(), gate: gate(s) }); } return o.call(this, k, v); };
      wrapped = rc;
    }
    const d = s.world ? s.world.day : -1;
    if (d !== lastDay) { lastDay = d; if (d >= FROM) out.days.push(Object.assign({ d }, gate(s))); }
  }, 5);
  iv.unref && iv.unref();
  process.on('exit', () => { try { if (S) out.exit = Object.assign({ d: S.world.day }, gate(S)); fs.writeFileSync(process.env.Y_OUT + '.' + seg + '.json', JSON.stringify(out)); } catch (e) { console.error('[y2098]', e.message); } });
}
