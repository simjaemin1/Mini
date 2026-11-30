#!/usr/bin/env node
'use strict';
// (@regress 없음 — 러너 밖 · T1528 표 뽑기 · 읽기만)
//   node scripts/t1528-table.js <runs 폴더> [done.txt] — share-<팔>-<시드>.json(lib-t1528-share) + <팔>.json(server-baseline-check) → 마크다운 표
//   팔 이름 = <직업묶음>-<0|1>-<시드> · off-<시드>(행위 env 없음). 끔비 = 같은 시드 off 판 인구 대비 · 쌍 비 = 같은 직업 env 손잡이 끔 대비.
const fs = require('fs'), path = require('path');
const S = require('./lib-t1528-share');
const dir = process.argv[2], doneF = process.argv[3];
const sec = {}; if (doneF && fs.existsSync(doneF)) for (const l of fs.readFileSync(doneF, 'utf8').split('\n')) { const [t, rc, s] = l.trim().split(/\s+/); if (t) sec[t] = { rc: +rc, s: +s }; }
const R = {};
for (const f of fs.readdirSync(dir)) {
  const m = /^share-(.+)-(\d+)\.json$/.exec(f); if (!m) continue;
  const r = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  let rh = null; try { const b = JSON.parse(fs.readFileSync(path.join(dir, m[1] + '.json'), 'utf8')); rh = b.byseed[m[2]].runHash; } catch (e) {}
  R[m[1]] = Object.assign(r, { rh, sec: sec[m[1]] });
}
const ORDER = ['farm', 'fish', 'wood', 'forage', 'hunt', 'all'];
const JOB = { farm: ['farmer'], fish: ['fisher'], wood: ['lumberjack'], forage: ['forager'], hunt: ['hunter'], all: S.JOBS };
const pct = (x) => x == null ? '—' : (100 * x).toFixed(1);
const n1 = (x) => (x == null ? '—' : (Math.round(x * 10) / 10).toLocaleString('en-US'));
const last = (r) => r && r.snaps && r.snaps.at(-1) || {};
const seeds = [...new Set(Object.keys(R).map((k) => k.split('-').at(-1)))].sort();
const out = [];
out.push('## 판 — 끝 날 · 인구 · 끔비(off) · 쌍 비(손잡이 끔) · 빈 마을 · 굶어 죽음 · 초/날 · 오류');
out.push('| 팔 | 시드 | 끝 날 | 인구 | 끔비 | 쌍 비 | 빈 마을 | 굶어 죽음 | 초/날 | rc | 탐침 오류 | runHash |');
out.push('|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const s of seeds) {
  const off = R['off-' + s];
  const row = (k, lab) => { const r = R[k]; if (!r) return; const L = last(r), O = last(off);
    const pair = /-1-/.test(k) ? last(R[k.replace('-1-', '-0-')]) : null;
    out.push(`| ${lab} | ${s} | ${L.day ?? '—'} | ${n1(L.pop)} | ${O.pop ? (L.pop / O.pop).toFixed(3) : '—'} | ${pair && pair.pop ? (L.pop / pair.pop).toFixed(3) : '—'} | ${L.empty ?? '—'} | ${n1(L.fd)} | ${r.sec && L.day ? (r.sec.s / L.day).toFixed(1) : '—'} | ${r.sec ? r.sec.rc : '—'} | ${r.err ? '있음' : '없음'} | ${r.rh || '—'} |`); };
  row('off-' + s, 'off');
  for (const g of ORDER) { row(`${g}-0-${s}`, g + ' 끔'); row(`${g}-1-${s}`, g + ' 켬'); }
}
out.push('');
out.push('## 몸이 넣은 몫 — 직업마다(곳간에 든 양 · 몸 / (몸 + 일괄)) · 두 번 센 양 · 넘침 · 몸 깎임 · 몸 없는 마을-날');
out.push('| 팔 | 시드 | 직업 | 몸 | 일괄 | 개간 | 몸 % | 두 번 | 넘침 | 몸 깎임 | 마을-날 | 몸 없는 날 | 그날 일괄 |');
out.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const s of seeds) for (const g of ORDER) for (const kn of ['0', '1']) {
  const r = R[`${g}-${kn}-${s}`]; if (!r) continue;
  for (const j of JOB[g]) { const A = r.acc[j];
    out.push(`| ${g} ${kn === '1' ? '켬' : '끔'} | ${s} | ${j} | ${n1(A.body)} | ${n1(A.batch)} | ${n1(A.clear)} | ${pct(S.shareOf(A))} | ${n1(A.dbl)} | ${n1(A.over)} | ${n1(A.bodyCut)} | ${A.vd} | ${A.vdNoBody} | ${n1(A.noBodyBatch)} |`); }
}
console.log(out.join('\n'));
