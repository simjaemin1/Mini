// T1662 표 — node tab.js <판 디렉터리>  (onone · anone 의 t1632.win · t1662.win · vwin.gz · d0 · first 를 읽어 판표.md 칸을 stdout 으로)
'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const D = process.argv[2];
const rd = (f) => { const p = path.join(D, f); if (!fs.existsSync(p)) return null; let s = fs.readFileSync(p); if (f.endsWith('.gz')) s = zlib.gunzipSync(s); return s.toString(); };
const jl = (f) => { const s = rd(f); return s ? s.trim().split('\n').filter(Boolean).map(JSON.parse) : []; };
const js = (f) => { const s = rd(f); return s ? JSON.parse(s) : null; };
const fmt = (x, d = 0) => x == null || Number.isNaN(x) ? '—' : (+x).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });
const out = [];
const P = (s) => out.push(s);
// ── 1. 끝 · 30날 창
const end = {};
for (const tag of ['onone', 'anone']) {
  const v = js(tag + '.t1632.vil.json'); const w = jl(tag + '.t1632.win.jsonl');
  if (!v) continue;
  const vs = v.villages, pop = vs.reduce((a, r) => a + r.pop, 0), fd = vs.reduce((a, r) => a + r.fd, 0), empty = vs.filter((r) => r.pop === 0).length;
  end[tag] = { pop, fd, empty, n: vs.length, cap: v.capEnvSeenByZone, maxBodies: v.maxBodies, day: v.day };
  P(`\n### ${tag} 끝(날 ${v.day}) 인구 ${fmt(pop)} · 굶어 죽음 ${fmt(fd)} · 빈 마을 ${empty}/${vs.length} · 존이 본 상한 ${v.capEnvSeenByZone == null ? '없음(null)' : v.capEnvSeenByZone} · 마을 최대 몸 ${v.maxBodies}`);
  P('| 날 | 인구 | 곳간(식량등가) | 창 사냥 | 창 거둠 | 창 fd | fd 누계 |\n|---|---|---|---|---|---|---|');
  for (const r of w) P(`| ${r.d} | ${fmt(r.pop)} | ${fmt(r.granaryFE)} | ${fmt(r.huntWin)} | ${fmt(r.harvestWin)} | ${fmt(r.fdWin)} | ${fmt(r.fdCum)} |`);
}
if (end.onone) P(`\n끔비 A = 1,755 / ${fmt(end.onone.pop)} = ${(1755 / end.onone.pop).toFixed(2)} · B = 2,077 / ${fmt(end.onone.pop)} = ${(2077 / end.onone.pop).toFixed(2)}` + (end.anone ? ` · (이 판 anone 재현 ${fmt(end.anone.pop)})` : ''));
// ── 2. 사냥 10날 창(anone)
const W = jl('anone.t1662.win.jsonl'), V = jl('anone.t1662.vwin.jsonl.gz').concat(jl('anone.t1662.vwin.jsonl'));
const byD = new Map(); for (const r of V) { let a = byD.get(r.d); if (!a) byD.set(r.d, a = []); a.push(r); }
P('\n### anone 사냥 10날 창\n| 날 | 짐승 | 사슴 · 멧돼지 · 토끼 | 마을 곁20칸 | n/K | 창 번식 | 창 사냥 죽음 | 창 굶음 | 창 그 밖 죽음 | 사냥꾼 몸 | 창 사냥꾼-날 | 창 잡음 | 마리/사냥꾼-날 | 창 고기 kg | kg/사냥꾼-날 | 창 깨움 | 창 판-분/마리 | 직업(농·어·사·석) |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
let pw = null; const rows2 = [];
for (const w of W) {
  const vr = byD.get(w.d) || [];
  const s = (k) => vr.reduce((a, r) => a + (r[k] || 0), 0);
  const B = w.beast || { alive: 0, by: {}, st: { died: {}, born: 0 } }, st = B.st, dd = st.died || {};
  const p = pw || { beast: { st: { born: 0, died: { hunt: 0, starve: 0, seen: 0, old: 0, pred: 0 } } }, h1195: { items: {} }, t1393: { wake: 0, huntMin: 0, hunt: 0 } };
  const pd = p.beast ? p.beast.st.died : {};
  const born = st.born - (p.beast ? p.beast.st.born : 0), hunt = (dd.hunt || 0) - (pd.hunt || 0), starve = (dd.starve || 0) - (pd.starve || 0), other = ['seen', 'old', 'pred'].reduce((a, k) => a + (dd[k] || 0) - (pd[k] || 0), 0);
  const kg = ((w.h1195 && w.h1195.items.meat_game) || 0) - ((p.h1195 && p.h1195.items.meat_game) || 0);
  const hd = s('hunterDaysW'), Kt = s('K'), nt = s('beast');
  const wake = (w.t1393 ? w.t1393.wake : 0) - (p.t1393 ? p.t1393.wake : 0), hmin = (w.t1393 ? w.t1393.huntMin : 0) - (p.t1393 ? p.t1393.huntMin : 0);
  const j = w.jobs || {};
  const row = { d: w.d, alive: B.alive, by: B.by, near: s('near20'), nK: Kt ? nt / Kt : null, born, hunt, starve, other, hunters: w.hunters, hd, kills: s('gotW'), kg, wake, hmin };
  rows2.push(row);
  P(`| ${w.d} | ${fmt(B.alive)} | ${fmt(B.by.deer || 0)} · ${fmt(B.by.wild_boar || 0)} · ${fmt(B.by.arctic_hare || 0)} | ${fmt(row.near)} | ${row.nK == null ? '—' : row.nK.toFixed(2)} | ${born} | ${hunt} | ${starve} | ${other} | ${w.hunters} | ${hd} | ${row.kills} | ${hd ? (row.kills / hd).toFixed(3) : '—'} | ${fmt(kg)} | ${hd ? (kg / hd).toFixed(2) : '—'} | ${fmt(wake)} | ${hunt ? fmt(hmin / hunt) : '—'} | ${j.farmer | 0}·${j.fisher | 0}·${j.hunter | 0}·${j.mason | 0} |`);
  pw = w;
}
fs.writeFileSync(path.join(D, 'anone.hunt-rows.json'), JSON.stringify(rows2));
// ── 3. 첫 거둠 앞 곳간(anone · onone)
for (const tag of ['anone', 'onone']) {
  const d0 = js(tag + '.t1662.d0.json'), fr = js(tag + '.t1662.first.json'); if (!d0 || !fr) continue;
  const fm = new Map(fr.villages.map((r) => [r.name, r]));
  const vv = jl(tag + '.t1662.vwin.jsonl.gz').concat(jl(tag + '.t1662.vwin.jsonl'));
  const fdBy = new Map(), dep = new Map(), fdPre = new Map(), burn = new Map(); vv.sort((a, b) => a.d - b.d);
  const pfe = new Map(d0.villages.map((r) => [r.name, { fe: r.fe, d: d0.day }]));
  for (const r of vv) {
    fdBy.set(r.name, (fdBy.get(r.name) || 0) + r.fdW);
    if (!dep.has(r.name) && r.pop > 0 && r.fe < r.pop) dep.set(r.name, r.d);
    const fh0 = (fm.get(r.name) || {}).firstHarvestDay; if (fh0 == null || r.d <= fh0 + 9) fdPre.set(r.name, (fdPre.get(r.name) || 0) + r.fdW);
    const q = pfe.get(r.name); if (q && r.d <= 30) { const inw = Object.values(r.inW || {}).reduce((a, x) => a + x, 0); const b = burn.get(r.name) || { use: 0, pd: 0 }; b.use += (q.fe - r.fe) + inw; b.pd += r.pop * (r.d - q.d); burn.set(r.name, b); }
    pfe.set(r.name, { fe: r.fe, d: r.d });
  }
  let cover = 0, coverReal = 0, n = 0, never = 0; const fds = [];
  const lines = [];
  for (const r of d0.villages) {
    const f = fm.get(r.name) || {}; n++;
    const fh = f.firstHarvestDay; if (fh == null) never++;
    if (fh != null && r.daysPP != null && r.daysPP >= fh) cover++;
    const b = burn.get(r.name); const dp = dep.has(r.name) ? dep.get(r.name) : null;
    if (fh != null && (dp == null || dp >= fh)) coverReal++;
    lines.push({ name: r.name, pop: r.pop, daysPP: r.daysPP, fh, dep: dp, burnPP: b && b.pd ? +(b.use / b.pd).toFixed(2) : null, fdPre: fdPre.get(r.name) || 0, cb: f.cumBefore || {}, fd: fdBy.get(r.name) || 0 });
  }
  lines.sort((a, b) => b.fd - a.fd);
  const hs = lines.map((l) => l.fh).filter((x) => x != null).sort((a, b) => a - b);
  const bl = lines.map((l) => l.burnPP).filter((x) => x != null).sort((a, b) => a - b), fdPreAll = lines.reduce((a, l) => a + l.fdPre, 0), fdAll = lines.reduce((a, l) => a + l.fd, 0);
  P(`\n### ${tag} 첫 거둠 앞 곳간 — 장부(1인 날수 ≥ 첫 거둠 날) 덮음 ${cover}/${n} · 실제(곳간이 첫 거둠 전에 안 마름) 덮음 ${coverReal}/${n} · 날0~30 1인 하루 소모 중앙 ${bl[bl.length >> 1]} · 첫 거둠(+창) 앞 fd ${fdPreAll}/${fdAll} · 거둠 없는 마을 ${never} · 첫 거둠 날 최소 ${hs[0]} · 중앙 ${hs[hs.length >> 1]} · 최대 ${hs[hs.length - 1]}`);
  P('| 마을 | 날0 인구 | 날0 곳간(1인 날수) | 1인 하루 소모(날0~30) | 곳간 마른 창 | 첫 거둠 날 | 그 사이 사냥 | 채집 | 고기잡이 | act | 나무·광 | fd 누계 |\n|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const l of lines.slice(0, 8)) { const c = l.cb; P(`| ${l.name} | ${l.pop} | ${l.daysPP} | ${l.burnPP} | ${l.dep == null ? '안 마름' : l.dep} | ${l.fh == null ? '없음' : l.fh} | ${fmt(c.hunt || 0)} | ${fmt(c.forage || 0)} | ${fmt(c.fish || 0)} | ${fmt(c.act || 0)} | ${fmt((c.wood || 0) + (c.mine || 0))} | ${l.fd} |`); }
  fs.writeFileSync(path.join(D, tag + '.first-rows.json'), JSON.stringify(lines));
}
console.log(out.join('\n'));
