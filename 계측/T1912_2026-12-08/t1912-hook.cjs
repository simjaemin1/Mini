// (@regress 없음 — 계측 훅 · 러너 밖 · T1912 · 판정 0 · 제품 파일 무접촉) — 메모리 안 글자 바꿈(랩 `t17-metrics.js` 판).
//   NODE_OPTIONS 맨 앞 `--require`. T1912_ARM = f30 — `T1419_FOOD_NEED=seen` 일 때 `t1419Days` 가 기근 문 자리 넷(`T1419_SITE` 값 '기근 문' 인 열쇠 —
//   famine · mason · rescue · foodsec)에서 부르는 쪽이 준 종전 수(legacy · 네 자리 다 30)를 돌려준다. 그 밖 자리는 seen 그대로.
//   T1912_META = 바꾼 자리 · 번 수 JSON. 바꾼 번 수가 1 이 아니면 멈춘다(rc 3).
'use strict';
const ARM = process.env.T1912_ARM || '';
if (ARM === 'f30' && /t17-metrics\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), Module = require('module');
  const ROOT = process.cwd(), V1F = path.join(ROOT, 'sim', 'economy-sim.js');
  const meta = { arm: ARM, edits: [] };
  const A = "  const _dd = day == null ? ((v && v._world && v._world.day) || 0) : day, _d = foodNeedDays(v, _dd);\n";
  const B = "  if (legacy != null && T1419_SITE[tag] === '기근 문') return legacy;   // [T1912 훅 f30]\n" + A;
  const _c = Module.prototype._compile;
  Module.prototype._compile = function (content, filename) {
    if (filename === V1F) {
      const n = content.split(A).length - 1;
      meta.edits.push({ file: 'sim/economy-sim.js', from: A.trim(), to: B.trim(), n, sites: null });
      if (n !== 1) { process.stderr.write(`[T1912] 바꾼 수 ${n}\n`); process.exit(3); }
      content = content.split(A).join(B);
    }
    return _c.call(this, content, filename);
  };
  process.on('exit', () => { if (process.env.T1912_META) try { fs.writeFileSync(process.env.T1912_META, JSON.stringify(meta, null, 1)); } catch (e) {} });
}
