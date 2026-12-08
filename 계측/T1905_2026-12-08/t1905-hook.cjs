// (@regress 없음 — 계측 훅 · 러너 밖 · T1905 · 판정 0 · 제품 파일 무접촉) — 메모리 안 글자 바꿈(랩 `t17-metrics.js` 판).
//   NODE_OPTIONS 맨 앞에 `--require` 로 싣는다(뒤에 두면 관찰기가 sim 을 먼저 실어 안 걸린다 · T1815 교훈).
//   T1905_ARM = ka | kb  (`T1419_FOOD_NEED=seen` 과 함께만 뜻이 있다)
//     ka = 링 `v._t1437` 이 한 해(`_t1437Year`)를 다 채우기 전에는 버틸 날 = 종전 30날(그 뒤는 seen 그대로)
//     kb = 링이 한 해를 채우기 전의 여유분(가뭄 값 자리) = 작물 달력의 가장 긴 무수확 구간(아래 셈 · 모든 마을 같은 달력)
//   T1905_META = 바꾼 자리 · 번 수 · kb 의 날 수를 적을 JSON. 바꾼 번 수가 1 이 아니면 곧바로 멈춘다(rc 3).
'use strict';
const ARM = process.env.T1905_ARM || '';
if (ARM && /t17-metrics\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), Module = require('module');
  const ROOT = process.cwd(), V1F = path.join(ROOT, 'sim', 'economy-sim.js');
  const meta = { arm: ARM, edits: [], compiled: [] };
  const EDITS = [];
  if (ARM === 'ka') {
    EDITS.push(['  const d = Math.max(1, best / C) + _b;\n',
      '  const d = (T1437_SEEN && (!v._t1437 || v._t1437.h < _t1437Year(d0))) ? 30 : Math.max(1, best / C) + _b;\n']);
  } else if (ARM === 'kb') {
    // 작물 달력의 가장 긴 무수확 구간: 청동기 작물 묶음(crops.T1201_BRONZE_SET)마다 그 파종 달의 날마다 심어 익는 날(readyDay)을 한 해 둘레에 찍고,
    //   찍힌 날 사이 가장 긴 빈 구간(날 수). 봄 기점 해 하나(3년 3월 1일)에서 — 모든 마을 같은 달력(랩 기본 세계는 마을별 작물을 안 고른다).
    const Cr = require(path.join(ROOT, 'server', 'crops')), Cal = require(path.join(ROOT, 'server', 'calendar'));
    const y0 = Cal.dayOf(3, 3, 1), H = new Array(365).fill(0);
    for (const id of Cr.T1201_BRONZE_SET) for (let p = y0; p < y0 + 365; p++) if (Cr.sowMonthsOf(id).includes(Cr.monthOf(p))) { const r = Cr.readyDay(id, p, 900); if (r != null) H[(r - y0) % 365] = 1; }
    let gap = 0, at = -1;
    for (let s = 0; s < 365; s++) { if (!H[s]) continue; let k = 1; while (!H[(s + k) % 365]) k++; if (k - 1 > gap) { gap = k - 1; at = s; } }
    meta.lean = { gap, after: Cal.dateOf(y0 + at), until: Cal.dateOf(y0 + at + gap + 1), harvestDays: H.reduce((a, x) => a + x, 0) };
    if (!(gap > 0)) { process.stderr.write('[T1905] 무수확 구간을 못 뽑음\n'); process.exit(3); }
    EDITS.push(['  if (!R || R.h < Y) b = _t1437Dr || 0;\n', `  if (!R || R.h < Y) b = ${gap};\n`]);
  } else { process.stderr.write('[T1905] 팔 이름?\n'); process.exit(3); }
  const _c = Module.prototype._compile;
  Module.prototype._compile = function (content, filename) {
    if (/\/sim\//.test(filename)) meta.compiled.push(path.relative(ROOT, filename));
    if (filename === V1F) for (const [a, b] of EDITS) {
      const n = content.split(a).length - 1;
      content = content.split(a).join(b);
      meta.edits.push({ file: 'sim/economy-sim.js', from: a.trim(), to: b.trim(), n });
      if (n !== 1) { process.stderr.write(`[T1905] 바꾼 수 ${n} — 판 버림\n`); process.exit(3); }
    }
    return _c.call(this, content, filename);
  };
  const save = () => { if (process.env.T1905_META) try { fs.writeFileSync(process.env.T1905_META, JSON.stringify(meta, null, 1)); } catch (e) {} };
  process.on('exit', save);
  setTimeout(save, 5000).unref();
}
