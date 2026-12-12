// T2103 켬 판 확인 — 존이 끝날 때 villages t2103Stat 을 적는다(읽기만 · env 안 읽음)
if (process.argv.some((a) => /server[\/\\]zone\.js$/.test(a))) {
  const fs = require('fs'), path = require('path');
  const w = () => { try { const M = require.cache[require.resolve(path.join(process.cwd(), 'server', 'villages'))]; if (M && M.exports.t2103Stat) fs.appendFileSync('/root/t2103/bl/stat.jsonl', JSON.stringify(Object.assign({ pid: process.pid, at: Date.now() }, M.exports.t2103Stat())) + '\n'); } catch (e) {} };
  process.on('exit', w); setInterval(w, 600000).unref();
}
