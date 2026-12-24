#!/usr/bin/env node
// (@regress 없음 — `webkit.yml` 의 판정 자 · T2367)
// === scripts/webkit-known.js — 웹킷 잡의 빨강이 **알려진 줄**뿐인가 ==========================================
//
// ★왜: 러너에는 그래픽 카드가 없어 웹킷이 초당 3 ~ 11장이고 몇 줄은 러너 탓으로 남는다. 번번이 빨강이면 아무도 안 본다 — 알려진 줄만 빨강이면
//   잡은 초록(요약에 "알려진 줄 N")이고, **새 줄이 하나라도 빨강이면 빨강**이다. 이 잡은 여전히 착지 문을 안 막는다.
// ★표: `scripts/webkit-known.txt` — 줄마다 `하네스 | 빨강 줄에 든 글자 | 까닭 | 적은 날짜`. 네 칸이 다 차야 한다(까닭 없는 줄 · 짧은 글자는 표가 틀린 것 = 빨강).
// ★판정은 러너(`run-regress.sh`)의 `RC` 줄에서 읽는다 — 러너가 실패로 센 판에서 까닭 줄을 하나도 못 찾으면 모르는 빨강이다(조용한 초록 0).
// 쓰는 법:
//   node scripts/webkit-known.js <러너 로그> <하네스 출력 폴더> <하네스…>     # 이름을 준 하네스마다 판정이 있어야 한다(안 돈 것 = 빨강)
//   node scripts/webkit-known.js --one <이름> <rc> <로그>                   # 러너 밖 자 하나(`shot-engines.js`)
'use strict';
const fs = require('fs'), path = require('path');
const KNOWN = process.env.WEBKIT_KNOWN || path.join(__dirname, 'webkit-known.txt');
const read = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch (e) { return ''; } };
//   화면 죽음 · 하네스 예외 — ✗ 줄 없이 끝난 판의 까닭 줄
const DIED = /Target crashed|Target page, context or browser has been closed|^\s*(\w*Error|오류|시한|하네스 예외)\b.*|^(오류|시한|하네스 예외).*/;

function table(txt) {
  const rows = [], bad = [];
  txt.split('\n').forEach((l, i) => {
    if (!l.trim() || l.trim().startsWith('#')) return;
    const c = l.split('|').map((x) => x.trim());
    if (c.length !== 4 || c.some((x) => !x) || c[1].length < 6 || !/^20\d\d-\d\d-\d\d$/.test(c[3])) bad.push(`${i + 1}째 줄: ${l.trim().slice(0, 120)}`);
    else rows.push({ name: c[0], text: c[1], why: c[2], at: c[3] });
  });
  return { rows, bad };
}
//   한 판의 빨강 줄 — ✗ 줄 전부 + 죽음 줄. 하나도 없으면 "까닭 모름"
function reds(out, rc) {
  const L = out.split('\n'), r = L.filter((l) => /^\s*✗/.test(l) && !/^\s*✗ RC=/.test(l)).map((l) => l.trim());
  const d = L.find((l) => DIED.test(l)); if (d) r.push(d.trim());
  return r.length ? r : [`까닭 줄 없음(rc ${rc})`];
}
function judge(runs, rows) {   // runs: [{ name, ok, rc, out }]
  const known = [], fresh = [];
  for (const x of runs) { if (x.ok) continue;
    for (const l of reds(x.out, x.rc)) { const k = rows.find((w) => w.name === x.name && l.includes(w.text)); (k ? known : fresh).push({ name: x.name, line: l.slice(0, 300), why: k ? k.why : '' }); } }
  return { known, fresh };
}
function main(a) {
  const T = table(read(KNOWN)); let runs;
  if (a[0] === '--one') runs = [{ name: a[1], ok: a[2] === '0', rc: a[2], out: read(a[3]) }];
  else {
    const V = {}; let cur = null;
    for (const l of read(a[0]).split('\n')) { const h = /^##### (\S+) #####/.exec(l); if (h) cur = h[1]; const r = /^\s*(✓|✗|⚠) RC=(\d+)/.exec(l); if (r && cur) { V[cur] = { ok: r[1] !== '✗', rc: r[2] }; cur = null; } }
    runs = a.slice(2).map((n) => Object.assign({ name: n, out: read(path.join(a[1], n + '.out')) }, V[n] || { ok: false, rc: '안 돎', out: '' }));
  }
  const J = judge(runs, T.rows), bad = T.bad.length || J.fresh.length || !runs.length;
  console.log(`${bad ? '✗' : '✓'} 웹킷 — 판 ${runs.length} · 새 빨강 ${J.fresh.length} · 알려진 줄 ${J.known.length}`);
  for (const x of T.bad) console.log(`- 표가 틀림(webkit-known.txt) ${x}`);
  for (const x of J.fresh) console.log(`- **새 빨강** ${x.name} — ${x.line}`);
  for (const x of J.known) console.log(`- 알려진 줄 ${x.name} — ${x.line} (${x.why})`);
  return bad ? 1 : 0;
}
module.exports = { table, reds, judge };
if (require.main === module) process.exit(main(process.argv.slice(2)));
