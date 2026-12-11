// (@regress 없음 — 계측 훅 · 러너 밖 · T1625 할 일 7 · 8 · 판정 0 · 제품 무접촉)
// ★[T1626 긴 판] t1625-pan-observe 사본 + 직업 구성 · 키별 곳간/생산 · 굶어 죽음 · 마을별 첫 청동 날 · 낡은 값 손해 훅. 제품 무접촉.
// === scripts/t1625-pan-observe.cjs — 짧은 판(랩 t17 · 서버 t577 존 아이) 관찰기: 끔 ↔ 켬 날 곡선 · 코너 자료 ===
//   랩: `node -r ./scripts/t1625-pan-observe.cjs scripts/t17-metrics.js 200 1020` (econ `tickWorldV2` 를 감싼다)
//   서버: NODE_OPTIONS `--require` 로 존 아이에서 `server/events` `scanDay` 를 감싼다(t1574-observe 와 같은 문).
//   T1625_OBS_OUT=<파일> 끝에 JSON 한 덩이. 세계에 아무것도 안 쓴다 — 단 `T1625_OBS_VEIN=<날>:<마을 번호>:<주석 부존>` 을 주면(끔 기본) 그날 그 마을 land.tin 만 바꾼다(광맥 한 줄 · 값 번짐 판).
//   날마다: 사람 · 빈 마을 · 광부 · 대장장이 · 주석 · 구리 · 청동 생산(dailyProductionBuf) · 위신재 든 마을 · 재경로 · 손절 · 교역량 · 값표 지문 · 주석 값 · CPU ms · 메모리.
'use strict';
const OUT = process.env.T1625_OBS_OUT;
const argv1 = process.argv[1] || '';
const MODE = /t17-metrics\.js$/.test(argv1) ? 'lab' : (/zone\.js$/.test(argv1) ? 'srv' : null);
if (OUT && MODE) {
  const path = require('path'), fs = require('fs'), Module = require('module');
  const ROOT = process.cwd();
  const R3 = (x) => Math.round((+x || 0) * 1000) / 1000;
  const ORN = ['gold', 'silver', 'gem', 'pearl', 'amber', 'jade', 'ivory', 'tigerhide', 'iron_relic'];
  const VEIN = (process.env.T1625_OBS_VEIN || '').split(':');
  const EMPTY = (process.env.T1625_OBS_EMPTY || '').split(':'), FOUND = (process.env.T1625_OBS_FOUND || '').split(':');
  let emptyDone = null, foundDone = null;
  const days = [], pops = [], px = [], tinPx = [], learn = [], mem = [];
  const LX = { jobs: [], keySt: [], keyPr: [], fd: [], firstBronze: {}, vill: [], stale: { n: 0, nStale: 0, size: 0, sunkLoss: 0, nEmptyDest: 0, nBail: 0, nSold: 0, ex: [] } };
  const KEYRE = /tin|copper|bronze|silver|jade|herb/;
  let preSnap = []; const newRows = [];
  let names = null, dist = null, last = -1, cpu0 = process.cpuUsage(), meta = { mode: MODE }, carPrev = new Map(), veinDone = null, tickMs = 0;
  const hashOf = (o) => { let h = 0; const ks = Object.keys(o).sort(); for (const k of ks) { const s = k + ':' + R3(o[k]); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; } return h; };
  const rec = (world) => {
    const d = world.day | 0; if (d === last) return; last = d;
    const V = (world.villages || []).filter((v) => v && !v._xz);
    if (!names) {
      names = V.map((v) => v.name);
      try {
        const v1 = require(path.join(ROOT, 'sim', 'economy-sim')), v2 = require(path.join(ROOT, 'sim', 'economy-sim-v2'));
        dist = V.map((a) => V.map((b) => { const x = a === b ? 0 : v1.villageDist(a, b); return isFinite(x) ? Math.round(x) : -1; }));
        meta.speed = v2.rumorDaySpeed();
        meta.coord = V.map((v) => v.coord ? [Math.round(v.coord.x), Math.round(v.coord.y)] : null);
        meta.landTin = V.map((v) => (v.land && v.land.tin) || 0);
        meta.coastal = V.map((v) => !!(v.land && v.land.coastal));
      } catch (e) { meta.err = String(e); }
    }
    if (VEIN.length === 3 && !veinDone && d >= +VEIN[0]) { const v = V[+VEIN[1]]; if (v && v.land) { veinDone = { day: d, name: v.name, before: v.land.tin || 0 }; v.land.tin = +VEIN[2]; meta.vein = veinDone; } }
    if (EMPTY.length === 2 && !emptyDone && d >= +EMPTY[0]) { const v = V[+EMPTY[1]]; if (v) { emptyDone = { day: d, name: v.name, pop: (v.npcs || []).length }; v.npcs = []; meta.emptied = emptyDone; } }
    if (FOUND.length === 2 && !foundDone && d >= +FOUND[0]) {
      try { const near = V[+FOUND[1]], E = require(path.join(ROOT, 'sim', 'economy-sim'));
        const ev = E.createVillage(Object.assign({}, near.land, { initialPop: 8, name: '새마을' })); ev._world = world; ev.coord = { x: near.coord.x + 600, y: near.coord.y + 600 };
        world.villages.push(ev); foundDone = { day: d, near: near.name, idx: V.length }; meta.founded = foundDone;
        meta.foundDist = V.map((v) => Math.round(E.villageDist(ev, v)));
      } catch (e) { foundDone = { err: String(e).slice(0, 200) }; meta.founded = foundDone; } }
    const cu = process.cpuUsage(), cms = ((cu.user - cpu0.user) + (cu.system - cpu0.system)) / 1000; cpu0 = cu;
    let bm = 0, bt = 0, pop = 0, empty = 0, miner = 0, smith = 0, hold = 0, holdAny = 0, cargo = 0, sent = 0;
    const prod = {}, st = { tin: 0, copper: 0, bronze: 0 }, pv = [], hs = [], tp = [];
    for (const v of V) {
      const n = (v.npcs || []).length; pop += n; if (!n) empty++; pv.push(n);
      for (const p of (v.npcs || [])) { const j = p && p.currentJob; if (j === 'miner') miner++; else if (j === 'smith') smith++; }
      const b = v.dailyProductionBuf || {};
      for (const k in b) if (/tin|copper|bronze/.test(k) && b[k] > 0) prod[k] = (prod[k] || 0) + b[k];
      const s = v.storage || {}; for (const k in st) st[k] += s[k] || 0;
      bm += v._bronzeWeaponMade || 0; bt += s.bronze_tool || 0;
      let o = 0; for (const k of ORN) o += s[k] || 0; if (o >= 1) hold++; if (o > 0) holdAny++;
      if (v.tradeStats) { cargo += v.tradeStats.cargoSent || 0; sent += v.tradeStats.caravansSent || 0; }
      const pc = v._priceCache; hs.push(pc ? hashOf(pc) : 0); tp.push(pc && typeof pc.tin === 'number' ? R3(pc.tin) : null);
    }
    { const jc = {}, ks = {}, kp = {}; let fd = 0, bw = 0;
      V.forEach((v, i) => {
        for (const p of (v.npcs || [])) { const j = p && p.currentJob; if (j) jc[j] = (jc[j] || 0) + 1; }
        fd += v._fdDeadTot || 0; if ((v._bronzeWeaponMade || 0) > 0) bw++;
        const s2 = v.storage || {}; for (const k in s2) if (KEYRE.test(k) && s2[k] > 0) ks[k] = (ks[k] || 0) + s2[k];
        const b2 = v.dailyProductionBuf || {}; for (const k in b2) if (KEYRE.test(k) && b2[k] > 0) kp[k] = (kp[k] || 0) + b2[k];
        if (!(i in LX.firstBronze) && ((s2.bronze || 0) > 0 || (s2.bronze_tool || 0) > 0 || (v._bronzeWeaponMade || 0) > 0)) LX.firstBronze[i] = d;
      });
      LX.jobs.push(jc); LX.keySt.push(ks); LX.keyPr.push(kp); LX.fd.push([fd, bw]);
      if (d % 10 === 0) LX.vill.push([d, V.map((v) => { let m = 0; for (const p of (v.npcs || [])) if (p && p.currentJob === 'miner') m++; return m; })]);
    }
    const A = world._tradeAudit || {};
    let nl = 0;
    const L = world._t1625;
    if (L && L.car) for (const [a, r] of L.car) for (const [b, sn] of r) { const key = a + '|' + b, o = carPrev.get(key); if (o !== sn) { carPrev.set(key, sn); nl++; learn.push([d, a, b, sn.day]); } }
    //   ★[T1626] 팔 둘(`L.know` — 접점 · 사슬 합침) — 쌍마다 아는 소식의 나이(가운데 · 90 % · 가장 늙은) · 모르는 쌍 · 날 0 소식뿐인 쌍 · 광맥 마을의 바뀐 스냅을 아는 마을 수 · 접점 종류별 누계
    let kw = null;
    if (L && L.know) {
      const ag = []; let unk = 0, nf = 0, vk = 0; const vn = meta.vein && meta.vein.name, vd = meta.vein && meta.vein.day;
      for (const a of V) { const r = L.know.get(a.name); for (const b of V) { if (b === a) continue; const sn = r && r.get(b.name); if (!sn) { unk++; continue; } ag.push(d - sn.day); if (sn.day === L.day0) nf++; }
        if (vn && a.name !== vn) { const sn = r && r.get(vn); if (sn && sn.day > vd) vk++; } }
      ag.sort((x, y) => x - y); const qq = (p) => ag.length ? ag[Math.min(ag.length - 1, Math.floor(p * ag.length))] : null;
      kw = { med: qq(0.5), p90: qq(0.9), max: ag.length ? ag[ag.length - 1] : null, unk, nf, vk: vn ? vk : null, stat: Object.assign({}, L.stat), R: L.R || 0, arm: L.arm };
    }
    const m = process.memoryUsage();
    days.push({ d, pop, empty, miner, smith, prod, st, bm: R3(bm), bt: R3(bt), hold, holdAny, reroute: A.reroute || 0, bail: A.bail || 0, auditN: A.n || 0, cargo: Math.round(cargo), sent, learn: nl, cpu: Math.round(cms), tick: Math.round(tickMs), heap: Math.round(m.heapUsed / 1048576), rss: Math.round(m.rss / 1048576), tl: (world.tradeLog || []).length });
    if (kw) days[days.length - 1].kw = kw;   // ★[T1626]
    pops.push(pv); px.push(hs); tinPx.push(tp); tickMs = 0;
  };

  const known = []; const seenId = new Set();
  const snap = (w) => { const day = w.day | 0;
    for (const c of (w.caravans || [])) if (c && c.state === 'outbound' && c.to && !c.to._xz && !seenId.has(c.id)) { seenId.add(c.id); known.push({ id: c.id, day, res: c.giveRes, amt: c.giveAmt, pTd: c.pTo_at_depart || 0, pFd: c.pFrom_at_depart || 0, from: c.from && c.from.name, toEmpty: !((c.to.npcs || []).length) }); }
    while (known.length && known[0].day < day - 40) known.shift(); };
  const preTick = (w) => { try { snap(w);
    if (w.tradeLog && !w.tradeLog.__h1626) { const o = w.tradeLog.push; Object.defineProperty(w.tradeLog, '__h1626', { value: 1 }); w.tradeLog.push = function () { for (const r of arguments) newRows.push(r); return o.apply(this, arguments); }; }
  } catch (e) { meta.preErr = String(e).slice(0, 200); } };
  const postTick = (w) => { try { snap(w);
    const S = LX.stale;
    for (const r of newRows) { if (!r || !r.sent) continue;
      const k = known.findIndex((p) => p.from === r.from && p.res === r.sent.res && p.pTd > 0 && Math.abs(p.amt - r.sent.amt) < Math.max(0.5, p.amt * 0.5)); if (k < 0) { S.unm = (S.unm || 0) + 1; continue; } const q = known.splice(k, 1)[0];
      S.n++; if (q.toEmpty) S.nEmptyDest++; if (r.abandoned || r.rerouted) S.nBail++; else S.nSold++;
      const pa = +r.sent.pAtTo || 0, amt = +r.sent.amt || 0;
      if (pa < q.pTd * 0.8) { S.nStale++; S.size += amt * (q.pTd - pa); }
      if (pa < q.pFd * 0.5) S.sunkLoss += amt * (q.pFd - pa);
    }
    newRows.length = 0;
  } catch (e) { meta.postErr = String(e).slice(0, 200); } };
  if (MODE === 'lab') {
    try {
      const V2F = path.join(ROOT, 'sim', 'economy-sim-v2.js'), _p = Module._extensions['.js'];
      Module._extensions['.js'] = function (m, filename) {
        const r = _p(m, filename);
        if (filename === V2F && typeof m.exports.tickWorldV2 === 'function' && !m.exports.__t1625obs) {
          const t0 = m.exports.tickWorldV2; m.exports.__t1625obs = 1;
          m.exports.tickWorldV2 = function (w) { preTick(w); const a = process.hrtime.bigint(); const x = t0.apply(this, arguments); tickMs += Number(process.hrtime.bigint() - a) / 1e6; try { postTick(w); rec(w); } catch (e) { meta.recErr = String(e && e.stack || e).slice(0, 300); } return x; };
        }
        return r;
      };
    } catch (e) {}
  } else {
    try {
      const V2F = path.join(ROOT, 'sim', 'economy-sim-v2.js'), _p = Module._extensions['.js'];
      Module._extensions['.js'] = function (m, filename) {
        const r = _p(m, filename);
        if (filename === V2F && typeof m.exports.tickWorldV2 === 'function' && !m.exports.__t1626obs) {
          const t0 = m.exports.tickWorldV2; m.exports.__t1626obs = 1;
          m.exports.tickWorldV2 = function (w) { preTick(w); const a = process.hrtime.bigint(); const x = t0.apply(this, arguments); tickMs += Number(process.hrtime.bigint() - a) / 1e6; try { postTick(w); } catch (e) {} return x; };
        }
        return r;
      };
    } catch (e) {}
    const Ev = require(path.join(ROOT, 'server', 'events')), mk = Ev.createLedger;
    Ev.createLedger = function () {
      const L = mk.apply(this, arguments), sd = L.scanDay;
      L.scanDay = function (world, day) { try { rec(world); } catch (e) { meta.recErr = String(e && e.stack || e).slice(0, 300); } return sd.apply(this, arguments); };
      return L;
    };
  }
  process.on('exit', () => { try { fs.writeFileSync(OUT, JSON.stringify({ meta, names, dist, days, pops, px, tinPx, learn, lx: LX })); } catch (e) {} });
}
