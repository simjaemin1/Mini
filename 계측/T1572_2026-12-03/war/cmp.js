'use strict';
// cmp.js <판 폴더> <안끊음:껐다켠:저장날:이름>… — T1548 table 의 견줌 기준(NOISE · ART 거름)을 그대로 쓰되 **날마다 다른 칸 전부**를 센다.
//   제외 목록(세계에 안 닿는 칸 · T1552 가 밝힌 것): V[*]._t719N · V[*]._t719N[*]  — 따로 세어 밝힌다(견줌에서는 뺀다).
//   견줌 = 접은 칸 지문 h(깊이 ≤ 3) + 인구 pop + 마을별 인구 지문 fp. 저장 날 다음날 ~ 끝(저장 날 + 20 이상).
const fs = require('fs'), path = require('path');
const R = process.argv[2];
const NOISE = /^(P|P\[\*\]|CM|CM\.chunks|CM\.chunks\[\*\]|CM\.chunks\[\*\]\.mobs|CM\.chunks\[\*\]\.mobs\[\*\]|S|Z)$|\.(playerId|packId)$/;
const ART = /^(V|W|B|B\[\*\](\..*)?|V\[\*\]|V\[\*\]\.econ|V\[\*\]\.econ\._near20|V\[\*\]\.econ\._weather|V\[\*\]\._bxQ|V\[\*\]\._site(\..*)?)$/;
const SCOPE = /^(V|W|econG)/;   // T1548 table 과 같은 견줌 범위(마을 · 세계 · econ 난수). P(몸 그릇) · CM · S · Z · B 는 참고 열로만(되살림이 몸 메모리를 다시 짓는 것 · 픽스처 깃발 때문에 늘 다르다)
const EXCL = /^V\[\*\]\._t719N(\[\*\])?$/;
const load = (id) => { const f = path.join(R, id, 'obs', 'day-1020.jsonl'); if (!fs.existsSync(f)) return null; const m = new Map(); for (const l of fs.readFileSync(f, 'utf8').split('\n')) { if (!l) continue; try { const r = JSON.parse(l); if (r.day != null) m.set(r.day, r); } catch (e) {} } return m; };
const out = ['| 판 | 저장 날 | 본 날(끝) | 저장 앞날까지 다른 날 | 저장+1 ~ 저장+20 다른 날(제외 뺀) | 끝까지 다른 날(제외 뺀) | 첫 갈림 날 | 첫 갈림 칸 | 제외 칸만 다른 날 수 | 끝 날 인구 | 참고: 몸·청크 그릇(P·CM·S) 다른 칸 수(저장+1 날) |', '|---|---|---|---|---|---|---|---|---|---|---|'];
const detail = [];
for (const a of process.argv.slice(3)) {
  const [u, c, cutS, note] = a.split(':'), cut = +cutS;
  const U = load(u), C = load(c); if (!U || !C) { out.push(`| ${c} | ${cut} | (판 없음) |||||||`); continue; }
  const mx = Math.min(Math.max(...C.keys()), Math.max(...U.keys()));
  let pre = 0; for (let d = 1; d <= cut; d++) { const x = U.get(d), y = C.get(d); if (x && y && (x.pop !== y.pop || x.fp !== y.fp || JSON.stringify(Object.keys(x.h || {}).filter((k) => x.h[k] !== (y.h || {})[k] && SCOPE.test(k) && !NOISE.test(k) && !ART.test(k) && !EXCL.test(k)))!=='[]')) pre++; }
  var refOther; let in20 = 0, all = 0, exOnly = 0, first = null; const perDay = [], keyDays = {}; var refOther = [];
  for (let d = cut + 1; d <= mx; d++) {
    const x = U.get(d), y = C.get(d); if (!x || !y || !x.h || !y.h) continue;
    let ks = Object.keys(Object.assign({}, x.h, y.h)).filter((k) => x.h[k] !== y.h[k] && !NOISE.test(k) && !ART.test(k));
    const other = ks.filter((k) => !SCOPE.test(k)).length; refOther.push(other);
    ks = ks.filter((k) => SCOPE.test(k));
    const ex = ks.filter((k) => EXCL.test(k)), real = ks.filter((k) => !EXCL.test(k));
    const popDiff = x.pop !== y.pop || x.fp !== y.fp;
    if (popDiff) real.unshift('(pop/fp)');
    if (real.length) { all++; if (d <= cut + 20) in20++; if (!first) first = { d, keys: real.slice(0, 6) }; for (const k of real) (keyDays[k] = keyDays[k] || []).push(d); }
    else if (ex.length) exOnly++;
    perDay.push([d, real.length, ex.length]);
  }
  const xe = U.get(mx), ye = C.get(mx);
  out.push(`| ${c} (${note || ''}) | ${cut} | ${mx} | ${pre}/${cut} | **${in20}** | ${all} | ${first ? first.d : '없음'} | ${first ? first.keys.join(' · ') : ''} | ${exOnly} | ${xe && ye ? xe.pop + ' ↔ ' + ye.pop : ''} | ${refOther[0]} |`);
  detail.push(`### ${c}\n칸별 다른 날: ` + (Object.keys(keyDays).length ? Object.entries(keyDays).map(([k, v]) => `${k} → ${v.length}날(${v[0]}~${v[v.length - 1]})`).join(' · ') : '없음') + `\n날마다(날:다른칸수:제외칸수) ${perDay.map((p) => p.join(':')).join(' ')}`);
}
console.log(out.join('\n') + '\n\n' + detail.join('\n\n'));
