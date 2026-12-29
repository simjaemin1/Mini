// T2446 — 켬 ↔ 끔 손님 표: 배탈 · 상함을 본 번 · 상해서 못 쓴 물고기 · 먹기 고리 분 · 낮은/끝 허기 · 쓰러짐 · 움집
//   node tab46.js 이름=<판 폴더> …   (판틀 guest96 · R.sick 의 fish = 든 물고기 묶음)
'use strict';
const fs = require('fs'), RAWK = /^(crucian|catfish|eel|loach|snakehead|mandarin|barbel|sweetfish|minnow|carp|trout|salmon)$/;
console.log(['판', '손님', '분', '낚음/던짐', '구운 것 먹음', '날것 먹음', '배탈(지수 섬)', '배탈로 깎임', '「상함」 본 번', '상한 날것(가장 많을 때)', '그중 피라미', '시든 날것(가장 많을 때)', '날것 가장 낮은 신선도', '먹을 것 묶음 분', '굽기 · 받기 분', '낮은 허기(분)', '끝 허기', '낮은 체력', '쓰러짐', '집터', '움집', '첫 먹기'].join('\t'));
for (const a of process.argv.slice(2)) { const [n, d] = a.split('='), J = JSON.parse(fs.readFileSync(d + '/run.json', 'utf8'));
  for (const r of J.guests) { if (!r || !r.sick) { console.log(n, r && r.vname, 'ERR', r && r.err); continue; }
    let on = false, sick = 0, drain = 0, sp = 0, spM = 0, wM = 0, f0 = 1, low = [1e9, 0], hp = 100, m = 0;
    for (const [s, q] of r.sick) { if (!q || typeof q !== 'object') continue; if (q.hu < low[0]) low = [q.hu, s]; hp = Math.min(hp, q.hp); const S = q.s, b = !!(S && ((+S.B || 0) > 0 || +S.hpPerH > 0)); if (b && !on) sick++; on = b; if (S && +S.hpPerH > 0) drain++;
      let c = 0, w = 0, mm = 0; for (const [k, L] of Object.entries(q.fish || {})) if (RAWK.test(k)) for (const [x, f, g] of L) { f0 = Math.min(f0, f); if (g === 'spoiled') { c += x; if (k === 'minnow') mm += x; } else if (g === 'wilt') w += x; } if (c > sp) { sp = c; m = mm; } wM = Math.max(wM, w); }
    const N = r.notices.map((x) => x[1]), cnt = (re) => N.filter((t) => re.test(t)).length, gaug = r.sick.filter((x) => x[1] && x[1].hu != null), seg = (re) => (r.segs.filter((s) => re.test(s.item)).reduce((q, s) => q + (s.dur || 0), 0) / 60).toFixed(1), M = (k) => (r.ms[k] == null ? '-' : (r.ms[k] / 60).toFixed(1));
    void spM; console.log([n, r.vname, (gaug[gaug.length - 1][0] / 60).toFixed(0), `${(r.fish.bites || []).filter((b) => b.res === '낚음').length}/${r.fish.casts}`, cnt(/^구운 .*먹었습니다/), cnt(/^(붕어|메기|뱀장어|미꾸라지|가물치|쏘가리|누치|은어|피라미|잉어|송어)\S* 먹었습니다/), sick, drain, cnt(/상함|상했습니다|상한/), sp, m, wM, f0.toFixed(2), seg(/물고기|낚|굽|먹|물가|불|구운|받기/), seg(/굽|구운|받기/), `${low[0].toFixed(0)}(${(low[1] / 60).toFixed(1)})`, gaug[gaug.length - 1][1].hu.toFixed(0), hp, r.downs, M('집터'), M('움집'), M('먹기')].join('\t')); } }
