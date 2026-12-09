'use strict';
// T1906 랩 표 — node lab06.js <폴더>  (t17 로그 ⓐ 줄 + t1894 관찰기 줄)
const fs = require('fs'), path = require('path');
const DIR = process.argv[2];
const row = (sd, a) => {
  const log = fs.readFileSync(path.join(DIR, `${sd}-${a}.log`), 'utf8');
  const m = log.match(/여덟 수\s+인구 (\d+) · 소멸 (\d+)\/(\d+) · 무기Q (\d+) · 확장셀 \d+ · 게시 (\d+)/);
  const L = fs.readFileSync(path.join(DIR, `${sd}-${a}.jsonl`), 'utf8').trim().split('\n').map((x) => JSON.parse(x)).filter((x) => x.r);
  const S = { b: 0, f: 0, fd: 0, nat: 0, war: 0, w: { b: 0, f: 0, fd: 0, nat: 0, em: 0, war: 0, out: 0, n0: 0, n1: 0 } };
  for (const x of L) for (const r of x.r) { S.b += r[3]; S.f += r[4]; S.fd += r[5]; S.nat += r[6]; S.war += r[7];
    if (x.d > 300 && x.d <= 400) { S.w.b += r[3]; S.w.f += r[4]; S.w.fd += r[5]; S.w.nat += r[6]; S.w.war += r[7]; S.w.em += r[9]; S.w.out += r[10]; } }
  const pop = (d) => { const x = L.find((y) => y.d === d); return x ? x.r.reduce((s, r) => s + r[2], 0) : null; };
  S.w.n0 = pop(300); S.w.n1 = pop(400);
  return { pop: +m[1], gone: +m[2], vil: +m[3], weap: +m[4], board: +m[5], ...S };
};
const out = ['| 시드 | 팔 | 사람 | 소멸 | 굶어 죽음 | 식 죽음 | 출생 | 자연사 | 싸움 | 무기Q | 게시 |', '|---|---|---|---|---|---|---|---|---|---|---|'];
const win = ['| 시드 | 팔 | 사람 날 300 → 400 | 출생 | 식 죽음 | 굶어 죽음 | 자연사 | 싸움 | 떠남 | 틱 밖 순 줄어듦 |', '|---|---|---|---|---|---|---|---|---|---|'];
for (const sd of ['1020', '7', '42']) for (const a of ['off', 'd']) { let R; try { R = row(sd, a); } catch (e) { continue; }
  out.push(`| ${sd} | ${a === 'off' ? '끔' : 'ⓓ'} | ${R.pop.toLocaleString('en')} | ${R.gone}/${R.vil} | ${R.fd} | ${R.f} | ${R.b.toLocaleString('en')} | ${R.nat} | ${R.war} | ${R.weap} | ${R.board.toLocaleString('en')} |`);
  win.push(`| ${sd} | ${a === 'off' ? '끔' : 'ⓓ'} | ${R.w.n0} → ${R.w.n1} | ${R.w.b} | ${R.w.f} | ${R.w.fd} | ${R.w.nat} | ${R.w.war} | ${R.w.em} | ${R.w.out} |`); }
console.log(out.join('\n') + '\n\n첫 겨울(날 301 ~ 400):\n' + win.join('\n'));
