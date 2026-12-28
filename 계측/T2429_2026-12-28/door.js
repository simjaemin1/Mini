#!/usr/bin/env node
// T2429 할 일 1 — 구울 물고기를 들고 물가(낚기 칸)를 떠난 때마다 한 줄: 분 · 마리 · 허기 · 불까지 걸음 · 모아 굽기 문이 닫힌 까닭.  node door.js [-v] 이름=run.json …
//   까닭은 판 기록의 칸 글 + 제품 셈(`onbFishPile`)을 같은 값으로 다시 한 것(-v = 줄마다 · 없으면 손님마다 합)
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
const FG = require(path.join(ROOT, 'server/fish-grill.js')), CR = FG.cookMap(), KO = FG.labelMap(), DAY = require(path.join(ROOT, 'server/kcal.js')).dayHunger(), DRAIN = DAY / 1440;
const args = process.argv.slice(2), V = args[0] === '-v' && args.shift(), CLEAR = [59, 34.25], sum = {}, KS = ['서버 답 「불 없음」', '첫 끼 앞', '셈이 참', '체력 줄 앞', '이미 나섬', '물 · 추위 · 그 밖 일', '모자란데 감'];
const spot = (s) => s && s.me && s.me.x + ',' + s.me.y;
for (const a of args) { const [nm, f] = a.split('='); for (const g of JSON.parse(fs.readFileSync(f)).guests) {
  const H = {}; for (const [, t] of g.notices) { const m = /^(.+?)(?:을|를)\(?.*먹었습니다\(허기 \+(\d+)/.exec(t); if (m) H[m[1]] = +m[2]; }
  const fed = (g.notices.find((x) => /먹었습니다/.test(x[1])) || [Infinity])[0], S = g.segs;
  const raw = (s) => { let n = 0, h = 0; for (const id of Object.keys(CR)) { const k = (s.inv || {})[CR[id].forItem] | 0; if (!k || /피라미|minnow/.test(CR[id].forItem)) continue; n += k; h += k * (H[CR[id].label] || H[KO[id]] || 3); } return { n, h }; };
  let last = null; const o = sum[nm + ' ' + g.vname] = {}, rows = [];
  for (let i = 1; i < S.length; i++) {
    const s = S[i], F = raw(s); if (/물고기 낚기/.test(s.item)) { last = s; continue; }
    if (!last || !F.n) { if (!F.n && last && s.start - last.end > 5) last = null; continue; }
    if (/찾고 있습니다/.test(s.guide)) continue;
    let st = null; for (let j = i; j < Math.min(S.length, i + 4) && st == null; j++) { const m = /(?:화덕|모닥불)[은는].*?(\d+)걸음/.exec(S[j].guide); if (m) st = +m[1]; }
    const hu = s.body.hunger, lv = hu < 26 ? 2 : 1, want = CLEAR[lv - 1] - hu, sps = 2, go = (st || 0) / sps, left = want + 2 * go * DRAIN - F.h + F.n * 20 * DRAIN;
    const why = /구울 불이 없/.test(s.guide) ? 0 : !/굽기/.test(s.item) ? 5 : s.start <= fed ? 1 : left <= 0 ? 2 : hu - (go + 20) * DRAIN <= 11 ? 3 : 6;
    o[why] = (o[why] || 0) + 1; rows.push(`| ${(s.start / 60).toFixed(1)} | ${F.n} | ${hu} | ${st == null ? '—' : st} | ${left.toFixed(1)} | ${KS[why]} | ${s.item} |`); last = null;
  }
  if (V) console.log(`\n### ${nm} ${g.vname}\n\n| 분 | 마리 | 허기 | 불까지 걸음 | 셈의 남은 몫(허기) | 문이 닫힌 까닭 | 칸 |\n|${' --- |'.repeat(7)}\n` + rows.join('\n'));
} }
console.log(`\n| 판 | 떠난 번 | ${KS.join(' | ')} |\n|${' --- |'.repeat(KS.length + 2)}`); const T = KS.map(() => 0);
for (const [k, o] of Object.entries(sum)) { console.log(`| ${k} | ${Object.values(o).reduce((a, b) => a + b, 0)} | ${KS.map((_, i) => { T[i] += o[i] || 0; return o[i] || 0; }).join(' | ')} |`); }
console.log(`| **합** | ${T.reduce((a, b) => a + b, 0)} | ${T.join(' | ')} |`);
