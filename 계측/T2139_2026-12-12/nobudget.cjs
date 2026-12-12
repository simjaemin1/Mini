// T2139 덧 — 귀로 몫 없음 팔(메모리 안 글자 · 한 자리) · t2139-hook 과 함께
require('/root/t2103/t2139-hook.cjs');
if (process.argv.some((a) => /server[\/\\]zone\.js$/.test(a))) {
  const M = require('module'), C0 = M.prototype._compile, A = 'if (state._t2132RetMs >= 50) { _rs.defer++; continue; }';
  M.prototype._compile = function (content, filename) {
    if (/server[\/\\]villages\.js$/.test(filename)) { const n = content.split(A).length - 1; require('fs').appendFileSync('/root/t2103/cur/nobudget.txt', `자리 ${n}\n`); content = content.replace(A, '/* T2139 덧 몫 없음 */'); }
    return C0.call(this, content, filename);
  };
}
