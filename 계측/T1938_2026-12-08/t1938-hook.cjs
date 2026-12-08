// (@regress 없음 — 계측 훅 · 러너 밖 · T1938 · 판정 0 · 제품 파일 무접촉) — 메모리 안 글자 바꿈(랩 `t17-metrics.js` 판). NODE_OPTIONS 맨 앞 `--require`.
//   T1938_STUB=1 — 계획 주거 줄(T966 · `houseDayBuild({ housing: _p }, …)`)의 빈 마을 꼴 대신 그 마을을 바탕(원형)으로 한 꼴을 넘긴다.
//   까닭: `T1437_READS=house` 에서 `t1437Read` → `foodNeedDays` 가 빈 꼴엔 1 을 돌려줘 계획 줄만 문턱이 40 · 25 → 1.33 · 0.83 이 된다(첫 해에도 · T1938 §1).
//   T1938_META = 바꾼 번 수 JSON(1 이 아니면 rc 3).
'use strict';
if (process.env.T1938_STUB === '1' && /t17-metrics\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), Module = require('module');
  const V1F = path.join(process.cwd(), 'sim', 'economy-sim.js'); const meta = { n: null };
  const A = 'houseDayBuild({ housing: _p }, _homeN,', B = 'houseDayBuild(Object.assign(Object.create(v), { housing: _p }), _homeN,';
  const _c = Module.prototype._compile;
  Module.prototype._compile = function (content, filename) {
    if (filename === V1F) { const n = content.split(A).length - 1; meta.n = n; if (n !== 1) { process.stderr.write('[T1938] 바꾼 수 ' + n + '\n'); process.exit(3); } content = content.split(A).join(B); }
    return _c.call(this, content, filename);
  };
  process.on('exit', () => { if (process.env.T1938_META) try { fs.writeFileSync(process.env.T1938_META, JSON.stringify(meta)); } catch (e) {} });
}
