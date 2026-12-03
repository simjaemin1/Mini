#!/usr/bin/env node
'use strict';
// (@regress 없음 — 러너 밖 · T1542 진단 표 · 제품 무변)
// === scripts/t1542-diag-table.js — 진단 판(`계측/T1542_*/diag.sh`)의 탐침 셋을 한 표로 ===
//   node scripts/t1542-diag-table.js <runs 폴더> <표 .md>
//   읽는 것: diag-<팔>-<시드>.json(lib-t1542-diag) · funnel-<팔>-<시드>.json(lib-act-funnel · T1502) · share-<팔>-<시드>.json(lib-t1528-share)
//   팔 이름 = 태그에서 `-<시드>` 를 뗀 것(파일 이름은 태그-시드라 `hunt-1020-1020` 꼴).
const fs = require('fs'), path = require('path');
const DIR = process.argv[2], OUTF = process.argv[3];
if (!DIR || !OUTF) { console.error('쓰는 법: t1542-diag-table.js <runs> <out.md>'); process.exit(2); }
const pc = (a, b) => (b > 0 ? (100 * a / b).toFixed(1) : '—');
const load = (f) => { try { return JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')); } catch (e) { return null; } };
const runs = {};
for (const f of fs.readdirSync(DIR)) {
  const m = /^(diag|funnel|share)-(.+)-(\d+)\.json$/.exec(f); if (!m) continue;
  const tag = m[2], seed = m[3], arm = tag.replace(new RegExp('-' + seed + '$'), '');
  const k = arm + '|' + seed; (runs[k] = runs[k] || { arm, seed })[m[1]] = load(f);
}
const keys = Object.keys(runs).sort();
const L = [];
L.push('# T1542 진단 표 — 사냥꾼 일터 · 어부 닿음 → 일함 (스크립트가 쓴 파일)', '');
L.push(`판 폴더: \`${DIR}\` · 판 수 ${keys.length}`, '');
// ① 사냥꾼 — 이 카드 탐침
const HW = ['own', 'noLife', 'noSite', 'stale', 'home', 'far', 'reach'];
const KO = { own: '판이 쥠(생활 틱 0)', noLife: '생활 틱 0', noSite: '일터 없음', stale: '지난 날 일터', home: '일터 = 집(T427)', far: '멂(300 px 밖)', reach: '닿음' };
L.push('## ① 사냥꾼 몸-날 — 까닭 하나에 하나(이 카드 탐침 `lib-t1542-diag`)', '');
L.push('| 팔 | 시드 | 끝 날 | 몸-날 | ' + HW.map((w) => KO[w] + ' %').join(' | ') + ' | 잡음(닿음 중 %) | 일터 900 px 안 짐승 0 / 1–4 / 5+ / 셀 수 없음 | 같은 일터 칸 겹침 몸-날 | 존 몹 사냥터 0 이 본 몸-날 % | 사냥터 목록 평균 |');
L.push('|' + '---|'.repeat(6 + HW.length + 4));
const sumH = {};
for (const k of keys) {
  const r = runs[k], d = r.diag; if (!d || !/^hunt/.test(r.arm)) continue;
  const h = d.hunter, S = sumH[r.arm] = sumH[r.arm] || { bd: 0, why: {}, kill: 0, bn: [0, 0, 0, 0], ov: 0, s0: 0 };
  S.bd += h.bd; for (const w of HW) S.why[w] = (S.why[w] || 0) + (h.why[w] || 0); S.kill += h.kill; for (let i = 0; i < 4; i++) S.bn[i] += h.beastNear[i]; S.ov += h.overlap; S.s0 += h.sites0;
  L.push(`| ${r.arm} | ${r.seed} | ${d.lastDay} | ${h.bd} | ` + HW.map((w) => pc(h.why[w] || 0, h.bd)).join(' | ') + ` | ${pc(h.kill, h.why.reach || 0)} | ${h.beastNear.join(' / ')} | ${h.overlap} | ${pc(h.sites0, h.bd)} | ${(h.sitesSum / Math.max(1, h.siteN)).toFixed(2)} |`);
}
for (const a of Object.keys(sumH)) { const S = sumH[a]; L.push(`| **${a} 합** | | | ${S.bd} | ` + HW.map((w) => '**' + pc(S.why[w] || 0, S.bd) + '**').join(' | ') + ` | ${pc(S.kill, S.why.reach || 0)} | ${S.bn.join(' / ')} | ${S.ov} | ${pc(S.s0, S.bd)} | |`); }
L.push('');
// ② 같은 판 — T1502 탐침(T1522 표의 자)
L.push('## ② 같은 판의 T1502 탐침(`lib-act-funnel` — T1522 깔때기 표의 자)', '');
L.push('| 팔 | 시드 | 직업 | 몸-날 | 나섬 % | 닿음 % | 일함 % | 못 닿은 까닭 틱0 · 일터없음 · 멂 % |');
L.push('|---|---|---|---|---|---|---|---|');
for (const k of keys) {
  const r = runs[k], f = r.funnel; if (!f) continue;
  for (const J of ['hunter', 'fisher']) {
    const R = f.rows && f.rows[J]; if (!R || !(R.bd > 0)) continue;
    if (J === 'hunter' && !/^hunt/.test(r.arm)) continue; if (J === 'fisher' && !/^fish/.test(r.arm)) continue;
    L.push(`| ${r.arm} | ${r.seed} | ${J} | ${R.bd} | ${pc(R.out, R.bd)} | ${pc(R.reach, R.bd)} | ${pc(R.work, R.bd)} | ${pc(R.why.noTick, R.bd)} · ${pc(R.why.noSite, R.bd)} · ${pc(R.why.far, R.bd)} |`);
  }
}
L.push('');
// ③ 어부 — 닿음 뒤 까닭
const FW = ['work', 'stop', 'noTry', 'none', 'full', 'budget', 'draw', 'miss', 'wait'];
const FK = { work: '일함', stop: 'T1217 멈춤', noTry: '던짐 0', none: '종 없음(철)', full: '짐 상한', budget: '마을 낚시 몫 0', draw: '어장 재고 거절', miss: '놓침만', wait: '기다림만' };
L.push('## ③ 어부 — 닿은 몸-날(일터 130 px 안)이 일하지 못한 까닭(이 카드 탐침)', '');
L.push('| 팔 | 시드 | 끝 날 | 몸-날 | 닿음 % | ' + FW.map((w) => FK[w] + ' %(닿음 중)').join(' | ') + ' | 몸 몫 %(T1528 자) | 몸 · 일괄 든 양 |');
L.push('|' + '---|'.repeat(7 + FW.length));
const sumF = {};
for (const k of keys) {
  const r = runs[k], d = r.diag; if (!d || !/^fish/.test(r.arm)) continue;
  const F = d.fisher, S = sumF[r.arm] = sumF[r.arm] || { bd: 0, reach: 0, why: {}, body: 0, batch: 0 };
  const sh = r.share && r.share.acc && r.share.acc.fisher, body = sh ? sh.body : 0, batch = sh ? sh.batch : 0;
  S.bd += F.bd; S.reach += F.reach; for (const w of FW) S.why[w] = (S.why[w] || 0) + (F.why[w] || 0); S.body += body; S.batch += batch;
  L.push(`| ${r.arm} | ${r.seed} | ${d.lastDay} | ${F.bd} | ${pc(F.reach, F.bd)} | ` + FW.map((w) => pc(F.why[w] || 0, F.reach)).join(' | ') + ` | ${pc(body, body + batch)} | ${body.toFixed(0)} · ${batch.toFixed(0)} |`);
}
for (const a of Object.keys(sumF)) { const S = sumF[a]; L.push(`| **${a} 합** | | | ${S.bd} | ${pc(S.reach, S.bd)} | ` + FW.map((w) => '**' + pc(S.why[w] || 0, S.reach) + '**').join(' | ') + ` | ${pc(S.body, S.body + S.batch)} | ${S.body.toFixed(0)} · ${S.batch.toFixed(0)} |`); }
L.push('');
// ④ 어부 던짐 결말 · 마을 낚시 몫 부름
L.push('## ④ 어부 던짐 결말(부른 수) · 마을 낚시 몫(`_t312Take`) 부름 — 몸 / 일괄', '');
L.push('| 팔 | 시드 | 기다림 | 종 없음 | 놓침 | 물림 | 몸 몫 0 · 몫 됨 | 일괄 몫 0 · 몫 됨 | 물림 결말: 손에 듦 · 짐 상한 · 몫 0 · 재고 거절 |');
L.push('|---|---|---|---|---|---|---|---|---|');
for (const k of keys) {
  const r = runs[k], d = r.diag; if (!d || !/^fish/.test(r.arm)) continue;
  const t = d.fisher.tries, T = d.fisher.take;
  const C = d.fisher.catch; L.push(`| ${r.arm} | ${r.seed} | ${t.wait || 0} | ${t.none || 0} | ${t.miss || 0} | ${t.bite || 0} | ${T.body0} · ${T.body1} | ${T.batch0} · ${T.batch1} | ${C ? [C.ok, C.full, C.budget, C.draw].join(' · ') + ' (재고 거절 ' + pc(C.draw, C.ok + C.full + C.budget + C.draw) + ' %)' : '—(이 판 탐침 앞 판)'} |`);
}
L.push('');
// ⑤ 사냥꾼 몸 몫(T1528 자)
L.push('## ⑤ 사냥꾼 곳간 몫(T1528 자 `lib-t1528-share` — 몸 = 몸 다리 · 일괄 = `_t1528As(\'batch\')` 안)', '');
L.push('| 팔 | 시드 | 몸 | 일괄 | 몸 % | 넘침 |');
L.push('|---|---|---|---|---|---|');
for (const k of keys) {
  const r = runs[k], s = r.share; if (!s || !/^hunt/.test(r.arm)) continue;
  const A = s.acc.hunter; L.push(`| ${r.arm} | ${r.seed} | ${A.body.toFixed(1)} | ${A.batch.toFixed(1)} | ${pc(A.body, A.body + A.batch)} | ${A.over.toFixed(1)} |`);
}
L.push('');
const errs = keys.map((k) => [k, runs[k].diag && runs[k].diag.err, runs[k].funnel && runs[k].funnel.err, runs[k].share && runs[k].share.err]).filter((x) => x[1] || x[2] || x[3]);
L.push(`탐침 오류: ${errs.length ? errs.map((e) => e.join(' ')).join(' · ') : '0'}`);
fs.writeFileSync(OUTF, L.join('\n') + '\n');
console.log(`쓴 표 ${OUTF} · 판 ${keys.length} · 오류 ${errs.length}`);
