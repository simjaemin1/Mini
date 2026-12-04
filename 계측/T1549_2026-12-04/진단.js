'use strict';
// (계측 자) T1549 진단 — 끔(지금) 에서 병종 짝마다 죽기까지 몇 대 · 몇 초 · 장면 여섯 길이 · 사기 문턱 밑 몸의 몫. 사기 팔 셋(끔 · 가 · 다).
//   node 계측/T1549_2026-12-04/진단.js [길이 팔 — 기본 끔] > 표_진단.md
const L = require('./lib.js');
const LEN = process.argv[2] || '끔';
const FRONT = ['militia', 'dagger', 'spear', 'pike', 'greataxe', 'champion'];
const out = [];
out.push(`## 길이 팔 ${LEN}\n`);
out.push('### 셈(식에서 · 맞음 평균 1.0 · 앞에서 · 방패 그대로)\n');
out.push('| 치는 쪽 ＼ 맞는 쪽 | ' + FRONT.map((y) => `${L.KO[y]}(체력 ${L.BC.UNITS[y].hp})`).join(' | ') + ' |');
out.push('|---' + '|---'.repeat(FRONT.length) + '|');
for (const x of FRONT) { const D = L.BC.UNITS[x]; const cells = [];
  for (const y of FRONT) { const T = L.BC.UNITS[y]; const dmg = D.atk * (T.shield > 0 ? (1 - T.shield) : 1); const n = Math.ceil(T.hp / dmg); cells.push(`${n}대 · ${((n - 1) * D.cd).toFixed(1)}초`); }
  out.push(`| ${L.KO[x]}(공격 ${D.atk} · ${D.cd}초마다) | ${cells.join(' | ')} |`); }
out.push('\n(방패는 맞는 쪽이 앞을 볼 때 피해 × (1 − 방패) · 방패 내구가 닳으면 그 뒤로는 다 들어간다 — 창방패 내구 60 · 석검 한 대 6 · 도끼 58.)\n');
for (const mor of ['끔', '가', '다']) {
  L.setKnobs(mor, LEN);
  out.push(`### 사기 팔 ${mor} — 1 ↔ 1 잰 값(40판 · 진 몸의 가운데)\n`);
  out.push('| A ＼ B | ' + FRONT.map((y) => L.KO[y]).join(' | ') + ' |');
  out.push('|---' + '|---'.repeat(FRONT.length) + '|');
  for (const x of FRONT) { const cells = [];
    for (const y of FRONT) { const r = L.many({ A: { [x]: 1, form: 'line' }, B: { [y]: 1, form: 'line' } }, 40, null, 1020 + FRONT.indexOf(x) * 10 + FRONT.indexOf(y));
      cells.push(`${r.hits ?? '—'}대 · ${r.ttk == null ? '—' : r.ttk.toFixed(1)}초 · A ${Math.round(100 * r.winA / r.N)} %`); }
    out.push(`| ${L.KO[x]} | ${cells.join(' | ')} |`); }
  out.push(`\n### 사기 팔 ${mor} — 장면 여섯(판 수 · 진 편 죽음 · 살아 달아남 · 이긴 편 죽음 · 쫓겨 죽은 몫 · 싸움 길이 가운데 · 한 몸 죽기까지 가운데(처음 맞은 때부터) · 죽은 몸 맞은 수 가운데 · 죽은 몸 중 안 꺾이고 죽음 · 죽기 전 사기가 문턱(${L.BC.M_BREAK}) 밑에 간 몫)\n`);
  out.push('| 장면 | 판 | 진 편 죽음 | 살아 달아남 | 이긴 편 죽음 | 쫓겨 죽은 몫 | 싸움 길이 | 한 몸 죽기까지 | 맞은 수 | 안 꺾이고 죽음 | 문턱 밑에 간 몫 |');
  out.push('|---|---|---|---|---|---|---|---|---|---|---|');
  for (const [nm, spec, hp] of L.SCENES) { const N = /20|40/.test(nm) ? 30 : 100; const r = L.many(spec, N, hp);
    out.push(`| ${nm} | ${N} | ${r.loseDie} % | ${r.loseFlee} % | ${r.winDie} % | ${r.chased} % | ${r.secs}초 | ${r.ttk == null ? '—' : r.ttk.toFixed(1)}초 | ${r.hits} | ${r.unbrokenDead} % | ${r.belowDead} % |`); }
  out.push('');
}
console.log(out.join('\n'));
