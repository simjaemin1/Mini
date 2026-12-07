// T1810 — 30날 덩이 표. node tab810.js '<덩이 a-b,...>' <obs 폴더>... (뒤 폴더가 같은 날을 덮는다 · .gz 도 읽음)
//   days.jsonl [id,pop,farm,fe,dead,starved,old,left,born,cells] · days79 v [vid,N,R,Rkg,nB,t0..t5,pop,fe,dP,hunger,gated,gates,lab,farmSet] · k-<팔>.jsonl [vid,N,fc,wood,slot,prod,fuel,K,logi,health,happy,dP,dead,acc,fd,nat,emig,(war,capOut)]
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const W = process.argv[2].split(',').map((s) => s.split('-').map(Number)), dirs = process.argv.slice(3);
const rdL = (p) => { if (fs.existsSync(p)) return fs.readFileSync(p, 'utf8'); if (fs.existsSync(p + '.gz')) return zlib.gunzipSync(fs.readFileSync(p + '.gz')).toString('utf8'); return ''; };
const D = new Map(), V79 = new Map(), K = new Map();
for (const dir of dirs) {
  for (const l of rdL(path.join(dir, 't1655-k-1020.days.jsonl')).split('\n')) if (l) { const j = JSON.parse(l); D.set(j.day, new Map(j.rows.map((r) => [r[0], r]))); }
  for (const l of rdL(path.join(dir, 't1655-k-1020.days79.jsonl')).split('\n')) if (l) { const j = JSON.parse(l); V79.set(j.day, j.v); }
  for (const f of fs.readdirSync(dir).filter((f) => /^k-.*\.jsonl(\.gz)?$/.test(f))) for (const l of rdL(path.join(dir, f.replace(/\.gz$/, ''))).split('\n')) if (l) { const j = JSON.parse(l); K.set(j.d, j.r); }
}
const days = [...D.keys()].sort((a, b) => a - b);
const born = new Map(); { const prev = new Map(); for (const d of days) { let s = 0; for (const [v, r] of D.get(d)) { const p = prev.get(v), b = r[8] || 0; s += p == null ? b : (b >= p ? b - p : b); prev.set(v, b); } born.set(d, s); } }
const near = (d) => { for (let e = d; e > 0; e--) if (D.has(e)) return D.get(e); };
const tot = (m, i) => { let s = 0; for (const r of m.values()) s += r[i] || 0; return s; };
const q = (a, f) => { a = a.filter(Number.isFinite).sort((x, y) => x - y); return a.length ? a[Math.min(a.length - 1, Math.floor((a.length - 1) * f))] : NaN; };
const ktot = (d, i) => { const r = K.get(d); if (!r || !r.length || r[0].length <= i) return null; let s = 0; for (const x of r) s += x[i] || 0; return s; };
const kNear = (d, i) => { for (let e = d; e > d - 5; e--) { const t = ktot(e, i); if (t != null) return t; } return null; };
const H = ['날', '사람 앞 → 끝', '출생', '죽음 늙어', '굶어', '그 밖(식)', '싸움(_warDeadTot)', '떠남', '장부 밖(출생 − Δ사람 − 죽음 − 떠남)', '장부 밖 − 전사 − 짐승(T1838 관찰기 칸 · 포로는 세계 안에서 옮겨 가 뺌)', '1297 닫힌 마을-날', '곳간 날치 가운데', '아래 사분위', '땔감 모자란 마을-날(fc<1)', 'fc 가운데(모자란 날)', '땔감 재고 합(끝날)', 'K 묶음 땔·식·자리(하루 평균 마을)', 'N>fuelK', 'N>slotK', '로지스틱 음수', '건강<0.5 마을-날', 'dP 가운데'];
console.log('| ' + H.join(' | ') + ' |'); console.log('|' + H.map(() => '---').join('|') + '|');
for (const [a, b] of W) {
  const A = near(a - 1), B = near(b); let bs = 0; for (let d = a; d <= b; d++) bs += born.get(d) || 0;
  const dead = tot(B, 4) - tot(A, 4), old = tot(B, 6) - tot(A, 6), st = tot(B, 5) - tot(A, 5), left = tot(B, 7) - tot(A, 7);
  let w0 = kNear(a - 1, 17); if (w0 == null) w0 = ktot(a, 17); const w1 = kNear(b, 17); const war = (w0 != null && w1 != null) ? w1 - w0 : '–';
  let gc = 0; const gd = [], dp = [];
  for (let d = a; d <= b; d++) { const v = V79.get(d); if (!v) continue; for (const r of v) { const g = (r[16] || []).find((x) => x[0] === '1297'); if (g && g[2]) gc++; if (r[11] > 0) gd.push(r[12] / r[11]); if (r[13] != null) dp.push(r[13]); } }
  let fs_ = 0, nk = 0, bf = 0, bp = 0, bs_ = 0, gtF = 0, gtS = 0, lg = 0, hl = 0; const fcs = []; let wood = null;
  for (let d = a; d <= b; d++) { const r = K.get(d); if (!r) continue; nk++; wood = 0;
    for (const x of r) { const [vid, N, fc, wd, sl, pr, fu, KK, lo, he] = x; wood += wd || 0; if (fc != null && fc < 1) { fs_++; fcs.push(fc); }
      const m = Math.min(sl, pr, fu); if (m === fu) bf++; else if (m === pr) bp++; else bs_++;
      if (N > fu) gtF++; if (N > sl) gtS++; if (lo < 0) lg++; if (he != null && he < 0.5) hl++; } }
  const per = (x) => nk ? (x / nk).toFixed(1) : '–';
  console.log(`| ${a} ~ ${b} | ${tot(A, 1)} → ${tot(B, 1)} | ${bs} | ${old} | ${st} | ${dead - old - st} | ${war} | ${left} | ${bs - (tot(B, 1) - tot(A, 1)) - dead - left} | ${(() => { const r0 = [...B.values()][0]; if (!r0 || r0.length < 13) return '–'; const ex = (tot(B, 10) - tot(A, 10)) + (tot(B, 11) - tot(A, 11)); const a0 = [...A.values()][0]; return a0 && a0.length >= 13 ? bs - (tot(B, 1) - tot(A, 1)) - dead - left - ex : '–'; })()} | ${gc} | ${q(gd, 0.5).toFixed(1)} | ${q(gd, 0.25).toFixed(1)} | ${nk ? fs_ : '–'} | ${fcs.length ? q(fcs, 0.5).toFixed(2) : '–'} | ${wood == null ? '–' : Math.round(wood)} | ${per(bf)} · ${per(bp)} · ${per(bs_)} | ${per(gtF)} | ${per(gtS)} | ${per(lg)} | ${nk ? hl : '–'} | ${q(dp, 0.5).toFixed(3)} |`);
}
