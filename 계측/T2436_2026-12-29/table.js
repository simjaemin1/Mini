#!/usr/bin/env node
// [T2436] 할 일 1 — 구울 물고기를 들고 굽기 칸이 선 때마다 한 줄(지난 판 기록만 읽음).  node table.js [-v] [--spots 나갈.json] [--tree 나무.json] 이름=run.json[,마을] …
//   한 번 = 굽기 · 「구울 불이 없습니다」 칸이 처음 선 때 → 그 물고기를 불에 얹은 알림(또는 칸이 다른 일로 넘어감). 분 = 그 사이.
//   아는 불 = 칸 글이 화덕 · 내 모닥불의 자리를 말함 · 없음 = 「구울 불이 없습니다」. 도끼 = 만든 알림 뒤 · 부러진 알림 앞.
//   나무 걸음 = `treewalk.sh` 가 그 판 끝 세계에서 잰 걸어서 닿는 가장 가까운 나무(판 동안 벤 것 몇 그루는 빠짐).
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..'), CR = require(path.join(ROOT, 'server/fish-grill.js')).cookMap();
const A = process.argv.slice(2), V = A.includes('-v'), opt = (k) => { const i = A.indexOf(k); return i < 0 ? null : A.splice(i, 2)[1]; }, SP = opt('--spots'), TR = opt('--tree');
const T = TR ? JSON.parse(fs.readFileSync(TR)) : {}, spots = {}, ALL = [], SPS = 2;
const M = (s) => (s / 60).toFixed(1), raw = (inv) => Object.values(CR).reduce((n, r) => n + (r.forItem === 'minnow' ? 0 : (inv || {})[r.forItem] | 0), 0);
for (const a of A.filter((x) => x.includes('='))) {
  const [nm, f0] = a.split('='), [f, vn] = f0.split(',');
  for (const g of JSON.parse(fs.readFileSync(f)).guests) {
    if (vn && g.vname !== vn) continue;
    const S = g.segs, N = g.notices, fed = (N.find((x) => /먹었습니다/.test(x[1])) || [Infinity])[0], rows = [];
    const axeAt = (t) => { let on = false; for (const [s, x] of N) { if (s > t) break; if (/도끼을\(를\) 만들어|도끼를 만들어/.test(x)) on = true; else if (/도끼.*(부러|부서|망가|닳아)/.test(x)) on = false; } return on; };
    const fires = N.filter((x) => /모닥불.*(놓았|피웠)|건설|지었습니다/.test(x[1])).map((x) => x[0]);
    for (let i = 1; i < S.length; i++) {
      const s = S[i], n = raw(s.inv), is = (q) => /굽기$/.test(q.item) || /구울 불이 없/.test(q.guide); if (!n || !is(s) || is(S[i - 1])) continue;
      if (/불 곁입니다/.test(s.guide) || (rows.length && rows[rows.length - 1].n === n && s.start - rows[rows.length - 1].t - rows[rows.length - 1].dur < 60 && !/물고기 낚기/.test(S[i - 1].item))) continue;   // 이미 불 곁 · 물 마시기에 끊긴 같은 길
      let k = i, no = null, st = null, own = false, here = false;
      for (; k < S.length && !/굽는 중|물고기 낚기|마을로 가기|받기$/.test(S[k].item) && raw(S[k].inv) >= n; k++) {
        const q = S[k]; if (/찾고 있습니다/.test(q.guide)) continue;
        if (no == null) { no = /구울 불이 없/.test(q.guide); here = /불 곁입니다|불 곁에 서면/.test(q.guide) && !/걸음/.test(q.guide); own = /내 모닥불/.test(q.guide); const m = /(\d+)걸음입니다/.exec(q.guide); if (!no && m) st = +m[1]; if (!no && here) st = 0; }
      }
      const cook = N.find((x) => x[0] >= s.start - 1 && /모닥불에 .*얹었습니다/.test(x[1])), end = k < S.length ? S[k].start : S[S.length - 1].end, made = S.slice(i, k).some((q) => /모닥불 피우기/.test(q.item));
      const key = `${nm}|${g.vname}|${M(s.start)}`, spot = [Math.round(s.me.x - 0), Math.round(s.me.y - 0)]; (spots[nm] = spots[nm] || {})[key] = spot;
      const wet = S.slice(Math.max(0, i - 3), i).some((q) => /물고기 낚기/.test(q.item) && s.start - q.end < 15);   // 낚던 물가에서 바로 선 칸인가(고침 ㉡ 는 물가에서만 선다)
      const r = { wet, nm, v: g.vname, t: s.start, n, hu: s.body.hunger, no: !!no, st, own, axe: axeAt(s.start), wood: (s.inv.wood | 0), tree: T[key] ? T[key].d : null, noFire: T[key] ? T[key].no : '', dur: end - s.start, done: k < S.length && /굽는 중|받기$/.test(S[k].item) || (cook && cook[0] <= end + 3), made, first: s.start < fed };
      rows.push(r); ALL.push(r); i = Math.max(i, k - 1);
    }
    if (V) { console.log(`\n### ${nm} ${g.vname}\n\n| 분 | 마리 | 허기 | 아는 불(걸음) | 도끼 | 나무(가방) | 나무까지 걸음 | 그 물가가 마을 땅 | 한 일 | 든 분 |\n|${' --- |'.repeat(10)}`);
      for (const r of rows) console.log(`| ${M(r.t)}${r.first ? ' 첫 끼 앞' : ''} | ${r.n} | ${r.hu} | ${r.no ? '**없음**' : r.st == null ? '있음' : `${r.own ? '제 불' : '화덕'} ${r.st}`} | ${r.axe ? '있음' : '—'} | ${r.wood} | ${r.tree == null ? '—' : r.tree} | ${r.noFire || '—'} | ${r.made ? '새로 피움' : r.done ? '가서 구움' : '못 굽고 딴 칸'} | ${M(r.dur)} |`); }
  }
}
if (SP) fs.writeFileSync(SP, JSON.stringify(spots));
const by = {}; for (const r of ALL) (by[r.nm + ' ' + r.v] = by[r.nm + ' ' + r.v] || []).push(r); const sum = (L) => `${L.length}번 ${M(L.reduce((t, r) => t + r.dur, 0))}분`;
//   제 불이 빠름 = 제품 문턱(`onbShoreSec`)과 같은 셈 — 첫 끼 뒤 · 마을 땅 밖 · 아는 불까지 왕복 초 > 나무 왕복 초(가방에 셋 있으면 0) + 베는 초
const CHOP = 8, NEED = 3, gain = (r) => (r.no || !(r.st > 0) || r.first || r.noFire === '마을 땅') ? 0 : 2 * r.st / SPS - ((r.wood >= NEED ? 0 : r.axe && r.tree != null ? 2 * r.tree / SPS : Infinity) + CHOP), own = (r) => gain(r) > 0;
console.log(`\n| 판 | 굽기 칸 | 아는 불 없음 | 없음 + 한 마리 | 〃 가운데 첫 끼 뒤 | 도끼(또는 나무 3) 있음 | 제 불이 빠름 | 〃 아끼는 분 |\n|${' --- |'.repeat(8)}`);
const line = (k, L) => console.log(`| ${k} | ${sum(L)} | ${sum(L.filter((r) => r.no))} | ${sum(L.filter((r) => r.no && r.n === 1))} | ${sum(L.filter((r) => r.no && r.n === 1 && !r.first))} | ${sum(L.filter((r) => r.axe || r.wood >= NEED))} | ${sum(L.filter(own))} | ${M(L.reduce((t, r) => t + (own(r) ? gain(r) : 0), 0))} |`);
for (const k of Object.keys(by)) line(k, by[k]); line('**합**', ALL);
const wl = ALL.filter((r) => own(r) && r.wet); console.log(`\n제 불이 빠른 순간 가운데 낚던 물가에서 바로 선 것 ${sum(wl)} · 아끼는 ${M(wl.reduce((t, r) => t + gain(r), 0))}분 (${wl.map((r) => `${r.nm} ${M(r.t)}`).join(' · ')})`);
