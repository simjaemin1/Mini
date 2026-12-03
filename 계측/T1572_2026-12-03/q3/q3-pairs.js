'use strict';
// (@regress 없음 — 러너 밖 · 판 귀 · T1551 · 제품 파일 무변 · 읽기와 감싸기만)
// scripts/t1551-pairs.js — 존 프로세스 귀: 도적 하루(`bandits.dayTick`)가 끝날 때마다 길목 표(`S.pairs` 키 → 단 id) · 기다리는 쌍 · 셈을 `<T1551_OUT>.jsonl` 한 줄로 덤프한다.
//   env `T1551_OUT=<앞머리>` 일 때만 · zone.js 프로세스만 · 감싼 함수는 원 값을 그대로 돌려준다.
const OUT = process.env.T1551_OUT || '';
if (!OUT || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const fs = require('fs');
const Module = require('module');
const put = (o) => { try { fs.appendFileSync(OUT + '.jsonl', JSON.stringify(o) + '\n'); } catch (e) { /* */ } };
let BAN = null;
const t0 = Date.now(), BOOT = OUT + '-boot.jsonl';
setInterval(() => {   // 부팅 귀 — 2초마다 길목 표 쌍 수(첫 도적 하루 전에도 본다) · 존 뜬 지 4분까지
  if (Date.now() - t0 > 240000) return;
  try { const P = BAN && BAN.t1551Pairs ? BAN.t1551Pairs() : null; const d = VIL ? VIL.routeDebug() : null; fs.appendFileSync(BOOT, JSON.stringify({ s: +((Date.now() - t0) / 1000).toFixed(1), pairs: P ? P.pairs.length : null, pend: P ? P.pend.length : null, last: BAN && BAN.t986 ? BAN.t986().lastDay : null, mem: d && d.mem, warmLeft: d && d.warmLeft, bst: BAN && BAN.t1551Stat ? BAN.t1551Stat() : null }) + '\n'); } catch (e) { /* */ }
}, 2000).unref();
function wrap(B) {
  BAN = B;
  if (!B || B.__t1551) return;
  Object.defineProperty(B, '__t1551', { value: true, enumerable: false });
  const dt = B.dayTick;
  B.dayTick = function () {
    const t0 = process.hrtime.bigint();
    try { return dt.apply(this, arguments); } finally {
      try {
        const P = B.t1551Pairs ? B.t1551Pairs() : null;
        let rd = null; try { if (VIL) { const d = VIL.routeDebug(); rd = { mem: d.mem, primed: d.primed, coldPrimed: d.coldPrimed, db: d.db, warmLeft: d.warmLeft, warmTotal: d.warmTotal, stale: d.stale }; rd.v = VIL.t1551Stat ? VIL.t1551Stat() : null; } } catch (e) { rd = { err: String(e.message) }; }
        put({ rd, w: Date.now(), wallMs: Number(process.hrtime.bigint() - t0) / 1e6, day: B.t986().lastDay, pairs: P && P.pairs, pend: P && P.pend, stat: B.t1551Stat ? B.t1551Stat() : null });
      } catch (e) { put({ err: String(e && e.message || e) }); }
    }
  };
}
let VIL = null;
const origReq = Module.prototype.require;
Module.prototype.require = function (id) {
  const r = origReq.apply(this, arguments);
  try { if (typeof id === 'string' && /(^|[\\/])bandits(\.js)?$/.test(id)) wrap(r); if (typeof id === 'string' && /(^|[\\/])villages(\.js)?$/.test(id) && r && r.routeDebug) VIL = r; } catch (e) { /* */ }
  return r;
};
