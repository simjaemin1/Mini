// T2264 판 요약 — 먹음 · 시든 것 먹음(서버 먹음 알림의 "· 시듦 / 상함") · 배탈 첫 초 · 쓰러짐 · 체력 · 같은 말 분(analyze.js) · 말리기 · 칸 단추 먹기
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const f = process.argv[2], md = process.argv[3] || '/tmp/x.md';
const g = JSON.parse(fs.readFileSync(f, 'utf8')).guests[0];
const N = (g.eatN && g.eatN.length) ? g.eatN.concat((g.notices || []).filter((x) => !/먹었습니다\(허기|묶음은 비었|배탈|말리/.test(String(x[1])))) : (g.notices || []);
const eats = N.filter((x) => /먹었습니다\(허기/.test(String(x[1])));
const wilt = eats.filter((x) => /· (시듦|상함)/.test(String(x[1])));
const dry = N.filter((x) => /말리/.test(String(x[1])) && /얹었|시작|걸었/.test(String(x[1])));
const btnEat = (g.acts || []).reduce((a, r) => a + (r.acts || []).filter((s) => /^단추 .+ 먹기$/.test(s)).length, 0);
const A = JSON.parse(execFileSync(process.execPath, [path.join(__dirname, 'analyze.js'), f, md], { encoding: 'utf8', maxBuffer: 1 << 26 }).replace(/^[^{]*/, ''));
const segs = {}; for (const [s, d, t] of A.stallList || []) segs[t] = (segs[t] || 0) + d;
console.log(JSON.stringify({ v: g.vname, eats: eats.length, wilt: wilt.length, wiltAt: wilt.map((x) => x[0]), btnEat, sickFirst: g.sickFirst != null ? g.sickFirst : (g.R && g.R.sickFirst), sickSec: g.sickSec, downs: g.downs, hpMin: g.hpMin, endHp: A.end && A.end.hp, stallMin: A.stallMin, stallBy: segs, dry: dry.length, dryTxt: dry.slice(0, 3), nalchi: A.eatNalchi, catches: A.catches, cooks: A.cooks, vvOpenSec: g.vvOpenSec }));
