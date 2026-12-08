'use strict';
// T1855 계측 팔(제품 파일 0 줄 · 메모리 안 글자): econ `_raidScrum` 이 쓰는 세계 씨 흐름을 격리한다 — 부르기 앞 씨 상태를 떠 두고 끝나면 되돌린다.
//   약탈 판의 결과(누가 죽나 · 사상)는 그대로 주사위로 정하되, 그 뒤 세계 흐름(교역 · 캐러밴 · 회복이 나눠 쓰는 씨)은 약탈이 없던 것처럼 이어진다.
//   켬 팔 사람 차가 이 팔에서 사라지면 그 차는 "씨 흐름 밀림(갈림)"이고, 남으면 약탈 자체가 낸 길이다. NODE_OPTIONS 맨 앞(T1855_RNGISO=1 일 때만).
const fs = require('fs'), Module = require('module');
if (process.env.T1855_RNGISO !== '1' || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const c0 = Module.prototype._compile;
Module.prototype._compile = function (src, filename) {
  if (/[\\/]sim[\\/]economy-sim-v2\.js$/.test(filename)) {
    const a = 'function _raidScrum(escN, escAtk, gangN, gangArmed) {';
    if (src.split(a).length !== 2) throw new Error('T1855 rngiso: 바꾼 자리 없음');
    src = src.replace(a, 'function _raidScrum(escN, escAtk, gangN, gangArmed) { const __s = v1.rngState(); globalThis.__t1855Iso = (globalThis.__t1855Iso || 0) + 1; try { return _raidScrum0(escN, escAtk, gangN, gangArmed); } finally { v1.setRngState(__s); } }\nfunction _raidScrum0(escN, escAtk, gangN, gangArmed) {');
    try { fs.appendFileSync(process.env.T1855_OUT + '.iso', JSON.stringify({ ev: 'hook', file: filename }) + '\n'); } catch (e) {}
  }
  return c0.call(this, src, filename);
};
