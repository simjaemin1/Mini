'use strict';
// (계측 자) T1549 판 요약 — 판/*.jsonl → 표_판.md. 과녁 다섯: ⓐ 큰 싸움 넷 모두 한 몸 죽기까지 가운데 ≥ 4초(사기가 따라가는 시간 τ ≈ 2초의 두 배)
//   ⓑ1 진 편 죽음 ≤ 50 %(넷 중 가장 큰 값 · T1463 회전 10 ~ 31 % · 로마 큰 싸움 절반 넘게) · ⓑ2 이긴 편 죽음 ≤ 15 %(T1463 2 ~ 11 %) · ⓑ3 진 편 죽음 가운데 쫓겨 죽은 몫 ≥ 50 %(T1463 "대부분")
//   ⓒ 병종 상성 뒤집힘 0(끔 · 끔의 10 ↔ 10 이김 쪽과 같은 쪽)
const fs = require('fs'), path = require('path'); const L = require('./lib.js');
const rows = []; for (const f of fs.readdirSync(path.join(__dirname, '판')).filter((f) => /^판\d+\.jsonl$/.test(f))) for (const l of fs.readFileSync(path.join(__dirname, '판', f), 'utf8').split('\n')) if (l.trim()) rows.push(JSON.parse(l));
const base = rows.find((r) => r.mor === '끔' && r.len === '끔');
const ORD = ['끔', 'k=0.6', 'k=0.45', 'k=0.33', 'k=0.25', 'dir', 'dir,rt=0.15', 'dir,rt=0.4', 'dir,k=0.6', 'dir,k=0.45', 'dir,k=0.33'];
rows.sort((a, b) => ['끔', '가', '다'].indexOf(a.mor) - ['끔', '가', '다'].indexOf(b.mor) || ORD.indexOf(a.len) - ORD.indexOf(b.len));
const rg = (a) => { const s = a.slice().sort((x, y) => x - y); return s[0] === s[s.length - 1] ? `${s[0]}` : `${s[0]} ~ ${s[s.length - 1]}`; };
const out = ['| 사기 | 길 · 값 | 싸움 길이(넷) | 한 몸 죽기까지(넷) | 진 편 죽음 | 살아 달아남 | 이긴 편 죽음 | 쫓겨 죽은 몫 | 안 꺾이고 죽음 | 혼자 행상 죽음(행복 1 · .9 · .7 · .55 · .4 · /200) | 상성 뒤집힘 | ⓐ | ⓑ1 | ⓑ2 | ⓑ3 | ⓒ | 과녁 |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|'];
const J = [];
for (const r of rows) {
  const B = r.big; const ttk = B.map((b) => b.ttk == null ? null : +b.ttk.toFixed(1)), secs = B.map((b) => b.secs); const ttkN = ttk.filter((x) => x != null);
  let ld = 0, ch = 0; for (const b of B) { ld += b.loseDie; ch += b.chased * b.loseDie / 100; }
  const chased = ld ? Math.round(100 * ch / ld) : 0;
  const fl = base && r.M ? L.flips(base.M, r.M) : [];
  const ta = !ttkN.length || Math.min(...ttkN) >= 4, tb1 = Math.max(...B.map((b) => b.loseDie)) <= 50, tb2 = Math.max(...B.map((b) => b.winDie)) <= 15, tb3 = chased >= 50, tc = fl.length === 0;
  const sc = [ta, tb1, tb2, tb3, tc].filter(Boolean).length; const o = (x) => x ? '○' : '✗';
  J.push({ mor: r.mor, len: r.len, sc, ta, tb1, tb2, tb3, tc, ttk, secs, fl, solo: r.solo, loseDie: B.map((b) => b.loseDie), flee: B.map((b) => b.loseFlee), winDie: B.map((b) => b.winDie), chased });
  out.push(`| ${r.mor} | ${r.len} | ${rg(secs)}초 | ${ttkN.length ? rg(ttkN) + '초' : '—'}${ttkN.length < ttk.length ? '(죽음 0 싸움 ' + (ttk.length - ttkN.length) + ')' : ''} | ${rg(B.map((b) => b.loseDie))} % | ${rg(B.map((b) => b.loseFlee))} % | ${rg(B.map((b) => b.winDie))} % | ${chased} % | ${rg(B.map((b) => b.unbrokenDead))} % | ${r.solo.join(' · ')} | ${fl.length}${fl.length ? ' ' + fl.join(' · ') : ''} | ${o(ta)} | ${o(tb1)} | ${o(tb2)} | ${o(tb3)} | ${o(tc)} | ${sc}/5 |`);
}
out.push('', '### 장면 여섯(줄 = 사기 · 길) — 진 편 죽음 · 살아 달아남 · 이긴 편 죽음 · 싸움 길이 · 한 몸 죽기까지', '');
out.push('| 사기 | 길 · 값 | ' + L.SCENES.map((s) => s[0]).join(' | ') + ' |', '|---|---' + '|---'.repeat(L.SCENES.length) + '|');
for (const r of rows) out.push(`| ${r.mor} | ${r.len} | ` + r.scenes.map((s) => `${s.loseDie} · ${s.loseFlee} · ${s.winDie} % · ${s.secs}초 · ${s.ttk == null ? '—' : s.ttk.toFixed(1)}초`).join(' | ') + ' |');
fs.writeFileSync(path.join(__dirname, '표_판.md'), '# T1549 본문 판 — 길 셋 × 값 × 사기 팔 셋(시드 1020 · 큰 싸움 넷 각 20판 · 장면 여섯 · 혼자 행상 100판 × 행복 다섯 · 상성 8 × 8 × 10판)\n\n' + out.join('\n') + '\n');
fs.writeFileSync(path.join(__dirname, '판', '요약.json'), JSON.stringify(J));
console.log(out.slice(0, rows.length + 2).map((l) => l.split(' | ').slice(0, 4).concat(l.split(' | ').slice(-7)).join(' | ')).join('\n'));
