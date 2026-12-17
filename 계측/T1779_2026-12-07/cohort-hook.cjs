// T1757 — 굶어 죽은 사람을 부팅 사람 / 날 1 ~ 90 출생 / 그 뒤로 나눔(판 자 · 제품 무접촉)
// 서버 econ 하루 끝(`server/events` createLedger().scanDay)마다 마을 명부 id 를 맞대어 사라진 id 와 `_fdDeadTot` 늘어난 수를 견준다.
//   사라진 수 = 늘어난 수 → 사라진 사람이 다 굶어 죽은 사람(정확) · 다르면 "섞임"으로 따로 센다(사라진 사람의 갈래 분포만 적음).
const fs = require('fs'), path = require('path');
const OUT = process.env.T1757_COHORT_OUT; const argv1 = process.argv[1] || '';
if (OUT && /zone\.js$/.test(argv1)) {
  const ROOT = path.join(__dirname, '..').replace(/\/scripts$/, '');
  const R = process.env.T1757_ROOT || '/home/user/wt-farm';
  const Ev = require(path.join(R, 'server', 'events')), mk = Ev.createLedger;
  const first = new Map(); const prev = new Map(); const prevFd = new Map(); let d0 = null;
  const S = { exact: { boot: 0, y90: 0, later: 0 }, mixed: { fd: 0, gone: { boot: 0, y90: 0, later: 0 } }, byBlk: {}, days: 0 };
  const coh = (id) => { const f = first.get(id); return f == null ? 'later' : (f <= d0 ? 'boot' : (f <= 90 ? 'y90' : 'later')); };
  const blk = (d) => { const k = Math.floor((d - 1) / 100) * 100 + 1; return S.byBlk[k] || (S.byBlk[k] = { boot: 0, y90: 0, later: 0, mixedFd: 0 }); };
  Ev.createLedger = function () {
    const L = mk.apply(this, arguments), sd = L.scanDay;
    L.scanDay = function (world, day) {
      try {
        const d = world.day | 0; if (d0 == null) d0 = d; S.days = d;
        for (const v of (world.villages || [])) {
          const key = v.name || v.id; const ids = new Set((v.npcs || []).map((p) => p && p.id));
          for (const id of ids) if (!first.has(id)) first.set(id, d);
          const fd = v._fdDeadTot || 0, dfd = fd - (prevFd.has(key) ? prevFd.get(key) : fd);
          const pv = prev.get(key);
          if (pv && dfd > 0) {
            const gone = [...pv].filter((id) => !ids.has(id));
            const b = blk(d);
            if (gone.length === dfd) for (const id of gone) { const c = coh(id); S.exact[c]++; b[c]++; }
            else { S.mixed.fd += dfd; b.mixedFd += dfd; for (const id of gone) S.mixed.gone[coh(id)]++; }
          }
          prev.set(key, ids); prevFd.set(key, fd);
        }
        if (d % 50 === 0) fs.writeFileSync(OUT, JSON.stringify(S));
      } catch (e) { S.err = String(e && e.stack || e).slice(0, 300); }
      return sd.apply(this, arguments);
    };
    return L;
  };
  process.on('exit', () => { try { fs.writeFileSync(OUT, JSON.stringify(S)); } catch (e) {} });
}
