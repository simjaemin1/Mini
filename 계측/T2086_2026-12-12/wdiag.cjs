// 판 자 진단(커밋 안 함): econ 날마다(DIAG_FROM ~ DIAG_TO) 걸음 캐시 · 교역로 캐시 · 길 규칙 판 · 걸음 일감 지문을 T577_OUT.wdiag.json 에
if (/server[\\/]zone\.js$/.test(process.argv[1] || '') && process.env.T577_OUT) {
  const path = require('path'), fs = require('fs'), cr = require('crypto'); const ROOT = path.dirname(path.dirname(path.resolve(process.argv[1])));
  const V = path.join(ROOT, 'server', 'villages.js'); const F = +process.env.DIAG_FROM || 100, T = +process.env.DIAG_TO || 108;
  const out = []; let last = -1;
  const h = (s) => cr.createHash('md5').update(s).digest('hex').slice(0, 10);
  const snap = (s, d) => {
    let RR = null; try { RR = require(path.join(ROOT, 'server', 'road-rule.js')); } catch (e) {}
    const W = {}; for (const [k, e] of (s.walkCache || new Map())) W[k] = h((e.pts || []).map((p) => p.x + ',' + p.y).join(';')) + '|' + (e.v == null ? '-' : 'v') + '|' + e.ok + '|' + (e.coarse && e.coarse.length);
    const R = {}; for (const [k, p] of (s.routeCache || new Map())) R[k] = h(JSON.stringify(p));
    let lev = null; try { const RD = s.roads; if (RD && RD.snapshot) lev = h(JSON.stringify(RD.snapshot())); } catch (e) {}
    out.push({ d, ver: RR && RR._S ? RR._S.ver : null, walk: W, route: R, jobs: s._walkJobs ? [...s._walkJobs.keys()].sort() : [], lev });
    fs.writeFileSync(process.env.T577_OUT + '.wdiag.json', JSON.stringify(out));
  };
  setInterval(() => { let s = null; try { s = require(V).__t740(); } catch (e) {} if (!s || !s.world || !s.ready) return; const d = s.world.day | 0; if (d === last) return; last = d; if (d >= F && d <= T) snap(s, d); }, 1);
}
