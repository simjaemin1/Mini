// 갈래 나누기 판(러너 밖 · 판정 0 · 제품 무접촉): T1532 켬 판에서 ① 값 깎기 · ② 사 온 · 노획 청동 셈 가운데 하나만 끈다 — 소스 글자 바꾸기(하네스 미끼와 같은 꼴)
//   T1532_SPLIT=noin  → ② 끔(그날 들어온 근접검 · 청동을 오늘 칸에 안 얹는다 · 노획 넘김 안 함) — ① 만
//   T1532_SPLIT=noval → ① 끔(값 몫 늘 1 — 순수출가 그대로) — ② 만
'use strict';
const MODE = process.env.T1532_SPLIT; if (!MODE) return;
const fs = require('fs'), path = require('path'), M = require('module');
const ROOT = process.cwd(), ES = path.join(ROOT, 'sim', 'economy-sim.js'), WC = path.join(ROOT, 'sim', 'war-core.js');
const REP = {
  noin: [[ES, '    if (T1532_CAST_SOLD) _t1532Take(v);', ''], [WC, '  if (_T1532 && loserE) _t1532LootIn(winnerE, loserE, gain);', '']],
  noval: [[ES, 'return pw > 0 ? pw * t1532SellWait(v).f : pw; }', 'return pw; }']],
}[MODE];
if (!REP) throw Error('T1532_SPLIT 모름 ' + MODE);
const old = M._extensions['.js'];
M._extensions['.js'] = function (mod, name) {
  const rs = REP.filter(([f]) => f === name);
  if (rs.length) { let src = fs.readFileSync(name, 'utf8'); for (const [, a, b] of rs) { if (src.split(a).length !== 2) throw Error('갈래 자리 ' + a); src = src.replace(a, b); } return mod._compile(src, name); }
  return old(mod, name);
};
