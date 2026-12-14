// listen 뒤 60초 동안 이벤트 고리 막힘(10ms 박자 어긋남) 최대 · 상위 · 교역로 서명을 LAG_OUT 에
if (process.argv.some((a) => /server[\/\\]zone\.js$/.test(a))) {
  const fs = require('fs'), http = require('http');
  const L = http.Server.prototype.listen;
  http.Server.prototype.listen = function (...a) { this.once('listening', () => {
    const t0 = Date.now(); let last = Date.now(); const big = [];
    const iv = setInterval(() => { const n = Date.now(), d = n - last - 10; last = n; if (d > 50) big.push([n - t0, d]);
      if (n - t0 > 60000) { clearInterval(iv); let sig = null, dbg = null; try { const V = require(require('path').join(process.cwd(), 'server', 'villages')); dbg = V.routeDebug ? V.routeDebug() : null; sig = dbg && dbg.sig; } catch (e) { sig = 'err ' + e.message; }
        big.sort((x, y) => y[1] - x[1]); fs.writeFileSync(process.env.LAG_OUT || '/tmp/lag.json', JSON.stringify({ max: big[0] || null, top: big.slice(0, 10), n50: big.length, sig, mem: dbg && dbg.mem })); } }, 10);
  }); return L.apply(this, a); };
}
