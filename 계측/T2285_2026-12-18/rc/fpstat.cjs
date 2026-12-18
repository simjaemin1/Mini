// T2285 판 끝에 곁일 훑기 셈(__t2285 · __t2285W)을 한 줄 — 값 무변(읽기만)
if (process.argv.some((a) => /server[\/\\]zone\.js$/.test(a))) {
  const fs = require('fs'); const OUT = (process.env.T577_OUT || '/tmp/t85') + '.t2285.json';
  const dump = () => { try { for (const k of Object.keys(require.cache)) if (/[\\/]server[\\/]villages\.js$/.test(k)) { const V = require.cache[k].exports; fs.writeFileSync(OUT, JSON.stringify({ at: Date.now(), st: V.__t2285 ? V.__t2285() : null, w: V.__t2285W ? V.__t2285W() : null })); } } catch (e) {} };
  process.on('exit', dump); setInterval(dump, 120000).unref();
}
