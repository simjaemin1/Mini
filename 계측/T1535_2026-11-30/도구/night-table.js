// (러너 밖 · T1535 봇 판 표 — `night20.sh` 밖 폴더 → 표) 쓰는 법: node 계측/T1535_2026-11-30/도구/night-table.js <밖 폴더> [표.md]
'use strict';
const fs = require('fs');
const path = require('path');
const dir = process.argv[2];
const ks = fs.readdirSync(dir).filter((n) => /^k\d+$/.test(n)).sort((a, b) => a.slice(1) - b.slice(1));
const L = [];
const med = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
const kindKo = { berry_bush: '덤불', herb: '약초', rock: '바위', ore: '광맥', tree: '나무', crop: '밭', bld: '건물' };
L.push('| 판 | 시드 | 몰래(밤) 마을 · 거둔 것 · 한가운데서 · 날 | 누운 몫 | 원한 | 표지 | 몸이 본 때 | 마을 소식(날 뒤) · 줄 | 들킨(낮) 마을 · 거둔 것 | 원한 | 알림 | 표지 | 흔적 소식 |');
L.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
const Z = { us: 0, checks: 0, seen: 0, made: 0, merged: 0, gone: 0, n: 0, bodies: [] };
const S = { n: 0, news: 0, newsAfter: [], newsH: [], seen: [], g0: 0, mark: 0, dn: 0, dSame: 0, dHarm: [], abed: [] , err: 0, miss: [] };
const DAYMS = 1440000;   // 운영 하루 24분(`T577_BODY=1` 판 — 계측기 `st.dayMs` 와 같은 값)
for (const k of ks) {
  const f = path.join(dir, k, 'out.json');
  if (!fs.existsSync(f)) { L.push(`| ${k} | — | 판 결과 없음 | | | | | | | | | | |`); S.err++; continue; }
  const r = JSON.parse(fs.readFileSync(f, 'utf8'));
  if (r.z) { Z.n++; Z.us += r.z.sweepUs || 0; Z.checks += r.z.checks || 0; Z.seen += r.z.seen || 0; Z.made += r.z.made || 0; Z.merged += r.z.merged || 0; Z.gone += r.z.gone || 0; Z.bodies.push(r.z.bodies || 0); }
  const N = r.N || {}, D = r.D || {}, nw = (r.news || {});
  S.n++;
  const nN = nw.N || {}, nD = nw.D || {};
  const newsDay = nN.first ? nN.first.day : null;
  const after = newsDay != null && N.dayDone != null ? newsDay - N.dayDone : null;
  const newsH = nN.first && N.t0 ? (nN.first.t - N.t0) / DAYMS * 24 : null;
  if (nN.first) { S.news++; S.newsAfter.push(after); S.newsH.push(newsH); }
  if (nN.miss && !nN.first) S.miss.push(`${k}(날 ${nN.miss.day} · ${nN.miss.rows.map((r) => (r[3] ? r[3] + ' ' : '') + r[0]).join(' · ')})`);
  if (N.seenDays != null) S.seen.push(N.seenDays);
  if (N.harm === 0) S.g0++;
  if (N.mark) S.mark++;
  if (N.abed != null) S.abed.push(N.abed);
  const dOwnTrace = (nD.first ? 1 : 0) + (r.traces || []).filter((t) => t.trial === 'D').length;
  const dOk = (D.harm > 0) && D.note && !D.mark && dOwnTrace === 0;
  if (D.st === 'done') { S.dn++; if (dOk) S.dSame++; S.dHarm.push(D.harm); }
  const c = N.cand || {}, cd = D.cand || {};
  const line = nN.first && nN.first.rows && nN.first.rows[0] ? nN.first.rows[0].line : '—';
  L.push(`| ${k} | ${r.seed} | ${N.name || '—'} · ${kindKo[c.type] || c.type || '—'} · ${c.d != null ? c.d.toFixed(0) + '칸' : '—'} · ${N.dayDone != null ? N.dayDone + '날' : '—'} | ${N.abed != null ? N.abed.toFixed(2) : '—'} | ${N.harm} | ${N.mark ? '○' : '×'} | ${N.seenDays != null ? N.seenDays.toFixed(2) + '날(' + Math.round(N.seenDays * 24) + '시간)' : '못 봄'} | ${after != null ? after + '날 뒤(' + Math.round(newsH) + '시간)' : '없음'} · ${line} | ${D.name || '—'} · ${kindKo[cd.type] || cd.type || '—'} | ${D.harm != null ? +(+D.harm).toFixed(3) : '—'} | ${D.note ? '○' : '×'} | ${D.mark ? '○' : '×'} | ${dOwnTrace} |`);
}
L.push('');
L.push(`* 몰래 벤 판 ${S.n} · 마을 소식 ${S.news}/${S.n}(가운데 ${med(S.newsAfter)}날 뒤 · 가장 늦게 ${S.newsAfter.length ? Math.max(...S.newsAfter) : '—'}날 뒤 · 거둔 때에서 게임 시간 가운데 ${S.newsH.length ? Math.round(med(S.newsH)) : '—'}시간 · ${S.newsH.length ? Math.round(Math.min(...S.newsH)) : '—'} ~ ${S.newsH.length ? Math.round(Math.max(...S.newsH)) : '—'}시간) · 몸이 본 때 가운데 ${med(S.seen) != null ? med(S.seen).toFixed(2) : '—'}날(가장 늦게 ${S.seen.length ? Math.max(...S.seen).toFixed(2) : '—'}) · 원한 0 ${S.g0}/${S.n} · 표지 ${S.mark}/${S.n} · 거둘 때 누운 몫 가운데 ${med(S.abed) != null ? med(S.abed).toFixed(2) : '—'}`);
L.push(`* 들킨(낮) 판 ${S.dn} · 종전 같음(원한 ○ · 알림 ○ · 표지 × · 흔적 소식 0) ${S.dSame}/${S.dn} · 원한 ${[...new Set(S.dHarm.map((x) => +(+x).toFixed(3)))].sort((a, b) => a - b).join(' · ')}`);
if (S.err) L.push(`* 결과 없는 판 ${S.err}`);
if (S.miss.length) L.push(`* 장부에는 섰는데 소식 칸(여덟 줄)에 끝내 안 보인 판 — 그 칸을 채운 것: ${S.miss.join(' / ')}`);
if (Z.n) L.push(`* 흔적 문 세기(판 ${Z.n} 합): 표지 ${Z.made} · 같은 자국 겹침 ${Z.merged} · 본 것 ${Z.seen} · 아무도 모른 채 사라짐 ${Z.gone} · 훑은 수 ${Z.checks} · 훑기 CPU ${(Z.us / 1000).toFixed(1)} ms(한 번 ${Z.checks ? (Z.us / Z.checks).toFixed(1) : '—'} µs · 몸 ${Math.min(...Z.bodies)} ~ ${Math.max(...Z.bodies)})`);
const out = L.join('\n') + '\n';
if (process.argv[3]) fs.writeFileSync(process.argv[3], out); else process.stdout.write(out);
