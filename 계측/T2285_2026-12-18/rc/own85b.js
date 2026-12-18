// node own85.js <태그…> — (analyze · unshift 뒤) 입장 뒤 50 ms 넘는 막힘 가운데 곁일 현장 훑기가 임자(표본 절반 넘게)인 것 · 훑기 한 번 ms 표(sites.jsonl)
const fs = require('fs');
const RE = /^(_t2154Sites|_t2154SitesOld|_t2285Fast|_t2154Sites__o85) /;
for (const tag of process.argv.slice(2)) {
  const D = `/home/user/t2285rc/${tag}`, Dx = fs.existsSync(D + 'x') ? D + 'x' : D;
  const bot = JSON.parse(fs.readFileSync(`${D}/bot.json`, 'utf8')); const sh = +JSON.parse((bot.env && bot.env.LOC_ENV) || '{}').E2E_NOW_SHIFT_MS || 0;
  const w = bot.t0 + bot.welcome * 1000;
  const A = JSON.parse(fs.readFileSync(`${Dx}/blocks-attr.json`, 'utf8')).blocks.filter((b) => b.abs > w + 3000 && b.abs < (bot.stopAbs || Infinity));
  const own = [], rest = [];
  for (const b of A) { const busy = b.n - b.idle; const s = Math.max(0, ...b.incl.filter((x) => RE.test(x[0])).map((x) => x[1])); (busy > 0 && s >= busy * 0.5 ? own : rest).push(Object.assign({ share: busy ? s / busy : 0 }, b)); }
  const d2 = (a) => a.filter((b) => b.abs - bot.t0 > 900000); console.error(tag, "날2(900초 뒤) 50ms 넘음", d2(A).length, "훑기 임자", d2(own).length, d2(own).map((b)=>b.ms).join(" "), "| 날1 훑기 임자", own.length - d2(own).length);
  const sum = (a) => a.reduce((x, b) => x + b.ms, 0);
  const L = fs.readFileSync(`${D}/sites.jsonl`, 'utf8').trim().split('\n').map(JSON.parse).filter((x) => x.ms != null).map((x) => Object.assign(x, { abs: x.abs - sh }));
  const P = L.filter((x) => x.abs > w + 3000);
  const by = {}; for (const x of P) { const k = x.j; const o = by[k] || (by[k] = { n: 0, ms: 0, max: 0, rbN: 0, rbMs: 0, rcMs: 0 }); o.n++; o.ms += x.ms; o.max = Math.max(o.max, x.ms); o.rbN += x.rbN; o.rbMs += x.rbMs; o.rcMs += x.rcMs; }
  for (const o of Object.values(by)) for (const k of ['ms', 'max', 'rbMs', 'rcMs']) o[k] = +o[k].toFixed(1);
  const last = L.length ? L[L.length - 1].st : null;
  let lastSt = null; try { const S = fs.readFileSync(`${D}/sites.jsonl`, 'utf8').trim().split('\n').map(JSON.parse).filter((x) => x.st); lastSt = S.length ? S[S.length - 1].st : null; } catch (e) {}
  console.log(JSON.stringify({ tag, shift: sh, playMin: +(((bot.stopAbs || 0) - w) / 60000).toFixed(1), n50: A.length, max50: Math.max(0, ...A.map((b) => b.ms)),
    sites: { n: own.length, ms: sum(own), max: Math.max(0, ...own.map((b) => b.ms)), list: own.map((b) => `${b.ms}(${Math.round(b.share * 100)}%)`).join(' ') },
    scans: by, st: lastSt }));
  const top = rest.sort((a, b) => b.ms - a.ms).slice(0, 6).map((b) => `${b.ms} ${(b.paths[0] || [''])[0].split(' > ').slice(-3).join(' > ')}`);
  console.log('  남은 맨 위:', top.join('\n              '));
}
