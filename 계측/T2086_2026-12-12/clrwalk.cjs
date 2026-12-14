// 판 자 실험(커밋 안 함): econ 날이 CLR_DAY 가 되는 첫 순간 state.walkCache 를 비운다 — 다시 뜬 판의 "빈 걸음 캐시" 흉내(끊지 않고)
if (/server[\\/]zone\.js$/.test(process.argv[1] || '')) {
  const path = require('path'); const V = path.join(path.dirname(path.dirname(path.resolve(process.argv[1]))), 'server', 'villages.js');
  const D = +process.env.CLR_DAY || 101; const what = (process.env.CLR_WHAT || 'walk').split(',');
  let done = false;
  const iv = setInterval(() => { if (done) return; let s = null; try { s = require(V).__t740(); } catch (e) {} if (!s || !s.world || (s.world.day | 0) < D) return;
    done = true; clearInterval(iv); const n = {}; if (what.includes('walk') && s.walkCache) { n.walk = s.walkCache.size; s.walkCache.clear(); }
    console.log('[clrwalk] 날 ' + s.world.day + ' 비움 ' + JSON.stringify(n)); }, 1);
}
