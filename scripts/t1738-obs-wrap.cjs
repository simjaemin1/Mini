// @harness-only
// (@regress 없음 — 러너 밖 · T1738 판 자 프리로드 · 제품 무변)
// t1308 이어 도는 판의 마디마다 S2 관찰기(`t1696-bronze-observe.cjs` 서버 꼴 · 마을 장부)를 따로 쓰게 한다:
//   T1696_OUT = <마디 판 JSON>.t1696.json (마디 = 아이 프로세스 하나 · T577_OUT 이 마디마다 다르다).
//   관찰기 파일은 `T1738_OBS`(없으면 이 트리의 scripts/t1696-bronze-observe.cjs) — 관찰기는 ROOT 를 cwd 로 잡으니 다른 트리의 파일을 불러도 된다.
'use strict';
if (process.env.T577_OUT) {
  process.env.T1696_OUT = process.env.T577_OUT + '.t1696.json';
  require(process.env.T1738_OBS || require('path').join(__dirname, 't1696-bronze-observe.cjs'));
}
// ── T1738_DAILY=1 — 날마다 세계 한 줄(마디 판 JSON + '.t1738.json' · 50날마다 중간 저장 · 읽기만):
//   [날 · 사람 · 처음 본 몸(마디 첫날은 null) · 굶는 사람이 있는 마을 수(_fd > 0) · 빈 마을 · Σ_fdDeadTot · Σ_natDeadTot · Σ_deadTot · Σ_emigTot · 세계 곳간 날치(ΣTFE ÷ Σ사람)]
if (process.env.T577_OUT && process.env.T1738_DAILY === '1' && /zone\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), ROOT = process.cwd();
  const OUT = process.env.T577_OUT + '.t1738.json';
  const E = require(path.join(ROOT, 'sim', 'economy-sim'));
  const Ev = require(path.join(ROOT, 'server', 'events')), mk = Ev.createLedger;
  const rows = [], seen = new WeakSet(); let last = -1, first = true, keys0 = null, keysN = null; const vfuel = {};   // [T1787] 마을마다 50날 덩이(절대 날)의 땔감 모자란 날 수
  //   [T1758] 꼬리 열: 땔감 모자란 마을(_fuelCov < 1) · 식량 일꾼(farmer · fisher · hunter · forager) · 나무꾼(lumberjack) · 그 밖 일꾼 · 첫날 · 끝 마을 칸 이름(모든 마을 합집합 — 저장본에 없는 새 칸 찾기)
  const FOODJ = { farmer: 1, fisher: 1, hunter: 1, forager: 1 };
  const keysOf = (V) => { const k = new Set(); for (const v of V) for (const x of Object.keys(v)) k.add(x); return [...k].sort(); };
  const save = () => { try { fs.writeFileSync(OUT, JSON.stringify({ cols: ['d', 'pop', 'born', 'starveV', 'emptyV', 'fdTot', 'natTot', 'deadTot', 'emigTot', 'foodDays', 'fuelShortV', 'jFood', 'jLumber', 'jOther'], rows, keys0, keysN, vfuel })); } catch (e) {} };
  Ev.createLedger = function () {
    const L = mk.apply(this, arguments), sd = L.scanDay;
    L.scanDay = function (world, day) {
      try { const d = day | 0; if (d !== last) { last = d;
        const V = (world.villages || []).filter((v) => v && !v._xz);
        let pop = 0, born = 0, sv = 0, ev = 0, fd = 0, nat = 0, dead = 0, em = 0, fe = 0, fs_ = 0, jf = 0, jl = 0, jo = 0;
        for (const v of V) { if (v._fuelCov != null && v._fuelCov < 1) { fs_++; const b = Math.floor((d - 1) / 50); const o = vfuel[v.name] || (vfuel[v.name] = {}); o[b] = (o[b] || 0) + 1; } for (const q of (v.npcs || [])) { const j = q && q.currentJob; if (!j) continue; if (FOODJ[j]) jf++; else if (j === 'lumberjack') jl++; else jo++; } }
        if (first) keys0 = keysOf(V); keysN = keysOf(V);
        for (const v of V) { const ns = v.npcs || []; pop += ns.length; if (!ns.length) ev++; let s = 0;
          for (const q of ns) { if (!q) continue; if (!seen.has(q)) { seen.add(q); born++; } if ((q._fd || 0) > 0) s = 1; }
          sv += s; fd += v._fdDeadTot || 0; nat += v._natDeadTot || 0; dead += v._deadTot || 0; em += v._emigTot || 0;
          try { fe += E.totalFoodEquivalent(v) || 0; } catch (e) {} }
        rows.push([d, pop, first ? null : born, sv, ev, fd, nat, dead, em, Math.round(fe / Math.max(1, pop) * 100) / 100, fs_, jf, jl, jo]); first = false;   // [T1772] 하루 초 열(wallMs)은 뺐다 — 가상 시계가 hrtime 도 묶어 하루 0.2초로 나왔다 · 그 열을 넣던 고침이 `first = false` 를 주석으로 삼켜 T1772 마디 926 · 963 · 1000 의 출생 열이 null(장부 출생으로 갈음)
        if (d % 50 === 0) save(); } } catch (e) {}
      return sd.apply(this, arguments);
    };
    return L;
  };
  process.on('exit', save);
}
