'use strict';
// t1548-table.js <판 폴더> <안끊음:껐다켠:저장날:이름>… — 안 끊은 판 ↔ 껐다 켠 판을 날마다 견줘 markdown 표로.
//   처음 갈리는 날 = 저장 날 다음부터 인구(pop) · 마을별 인구 지문(fp)이 처음 다른 날 · 없으면 "끝까지 같음".
//   처음 다른 칸 = 접은 칸 지문 h 중 잡음(무작위 꼬리 이름 · 합 칸) · 번호/참조 몫(ART)을 거른 다른 칸 — 전수 덤프 날(한쪽이 덤프 행)은 건너뜀.
const fs = require('fs'), path = require('path');
const R = process.argv[2];
const NOISE = /^(P|P\[\*\]|CM|CM\.chunks|CM\.chunks\[\*\]|CM\.chunks\[\*\]\.mobs|CM\.chunks\[\*\]\.mobs\[\*\]|S|Z)$|\.(playerId|packId)$/;
const load = (id) => { const f = path.join(R, id, 'obs', 'day-1020.jsonl'); if (!fs.existsSync(f)) return null; const m = new Map(); for (const l of fs.readFileSync(f, 'utf8').split('\n')) { if (!l) continue; try { const r = JSON.parse(l); if (r.day != null) m.set(r.day, r); } catch (e) {} } return m; };
const ART = /^(V|W|B|B\[\*\](\..*)?|V\[\*\]|V\[\*\]\.econ|V\[\*\]\.econ\._near20|V\[\*\]\.econ\._weather|V\[\*\]\._bxQ|V\[\*\]\._site(\..*)?)$/;   // 번호 · 참조 · 빈 줄 때문에 다른 칸(되살린 순간부터 늘 있음 — 이 보고 1 절) · 부모 칸
const keys = (a, b, d, re) => { const x = a.get(d), y = b.get(d); if (!x || !y || !x.h || !y.h || x.dump || y.dump) return null;   // 전수 덤프 날의 접은 지문은 해시 깊이가 달라 견줄 수 없다(건너뜀)
   return Object.keys(x.h).filter((k) => x.h[k] !== y.h[k] && !NOISE.test(k) && !ART.test(k) && (!re || re.test(k))); };
const out = ['| 껐다 켠 판 | 저장 날 | 조건 | 본 날 | 저장 앞날까지 | 처음 갈리는 날(인구·마을별 인구) | 그날 인구(안 끊음 ↔ 켠) | 저장 다음날 다른 칸 수 | 처음 다른 칸이 나온 날 | 그날 다른 칸(위 6) | 끝 날 인구 |', '|---|---|---|---|---|---|---|---|---|---|---|'];
for (const a of process.argv.slice(3)) {
  const [u, c, cutS, note] = a.split(':'), cut = +cutS;
  const U = load(u), C = load(c); if (!U || !C) { out.push(`| ${c} | ${cut} | ${note || ''} | (판 없음) | | | | | | | |`); continue; }
  const mx = Math.min(Math.max(...C.keys()), Math.max(...U.keys()));
  let pre = 0, preBad = 0; for (let d = 1; d < cut; d++) { const x = U.get(d), y = C.get(d); if (!x || !y) continue; pre++; if (x.pop !== y.pop || x.fp !== y.fp) preBad++; }
  let fp = null, fk = null, fkeys = null;
  for (let d = cut + 1; d <= mx; d++) { const x = U.get(d), y = C.get(d); if (!x || !y) continue; if (!fp && (x.pop !== y.pop || x.fp !== y.fp)) fp = d; if (!fk) { const k = keys(U, C, d, /^(V|W|econG)/); if (k && k.length) { fk = d; fkeys = k; } } if (fp && fk) break; }
  const k1 = keys(U, C, cut + 1, /^(V|W|econG)/);
  const xe = U.get(mx), ye = C.get(mx);
  out.push(`| ${c} | ${cut} | ${note || ''} | ${mx} | ${pre}날 중 다른 ${preBad} | ${fp ? fp : '**끝까지 같음(' + mx + '날)**'} | ${fp ? U.get(fp).pop + ' ↔ ' + C.get(fp).pop : ''} | ${k1 ? k1.length : ''} | ${fk || '없음'} | ${fkeys ? fkeys.slice(0, 6).join(' · ') : ''} | ${xe && ye ? mx + '날 ' + xe.pop + ' ↔ ' + ye.pop : ''} |`);
}
console.log(out.join('\n'));
