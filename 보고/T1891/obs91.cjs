// T1891 서버 관찰기(읽기만 · 제품 0) — NODE_OPTIONS 맨 앞. 날마다: CPU 초 · 사람 · 굶어 죽음 · 떠남 · 죽음 · 닿은 짐(tradeLog 새 줄 · 고립 귀환 따로) · 길 규칙 셈(t1440Stat) · 원한 선 마을
const Module = require('module'), fs = require('fs'), path = require('path');
if (process.env.OBS91_OUT && process.env.SBC_HOOK === '1' && process.env.T577_OUT) {
  const OUT = process.env.OBS91_OUT + '.' + process.pid, ROOT = process.env.OBS91_ROOT;
  const oc = Module.prototype._compile;
  Module.prototype._compile = function (src, file) { if (/server[\/\\]villages\.js$/.test(file)) src = src + '\n;module.exports.__s91 = () => state;\n'; return oc.call(this, src, file); };
  const rows = []; let last = -1, V = null, c0 = null; const seen = new WeakSet();
  const cpu = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1e6; };
  const Ev = require(path.join(ROOT, 'server', 'events')); const mk = Ev.createLedger;
  Ev.createLedger = function () { const L = mk.apply(this, arguments); const sd = L.scanDay;
    L.scanDay = function (world, day) {
      try { const d = day | 0;
        if (d !== last && (world.villages || []).length > 1) {
          if (!V) V = require(path.join(ROOT, 'server', 'villages.js'));
          const c = cpu(); const dc = c0 == null ? null : +(c - c0).toFixed(2); c0 = c; last = d;
          let pop = 0, fd = 0, em = 0, dead = 0; for (const v of world.villages) { pop += (v.npcs || []).length; fd += v._fdDeadTot || 0; em += v._emigTot || 0; dead += v._deadTot || 0; }
          let arr = 0, aband = 0, amt = 0; const tl = world.tradeLog || []; for (let i = Math.max(0, tl.length - 3000); i < tl.length; i++) { const e = tl[i]; if (!e || typeof e !== 'object' || seen.has(e)) continue; seen.add(e); if (e.abandoned) aband++; else { arr++; amt += (e.sent && +e.sent.amt) || 0; } }
          let rr = null; try { const s = V.t1440Stat ? V.t1440Stat() : null; if (s) rr = { reroute: s.reroute, rerouteFail: s.rerouteFail, siteClose: s.siteClose, siteProt: s.siteProt, granClose: s.granClose, keep: s.keep, drop: s.drop, touch: s.touch, applied: s.applied, judgeCpu: +(+s.judgeCpu || 0).toFixed(1) }; } catch (e) {}
          let gv = 0; try { const st = V.__s91 ? V.__s91() : null; for (const vil of (st && st.villages) || []) { const e = vil && vil.econ; if (e && ((e._grudge && Object.keys(e._grudge).length) || (e._grudgeLand && Object.keys(e._grudgeLand).length))) gv++; } } catch (e) {}
          rows.push({ d, dc, pop, fd, em, dead, arr, aband, amt: +amt.toFixed(1), car: (world.caravans || []).length, rr, gv });
          try { fs.writeFileSync(OUT, JSON.stringify({ rows })); } catch (e) {}
        } } catch (e) { if (!globalThis.__e91) { globalThis.__e91 = 1; try { fs.writeFileSync(OUT + '.err', String(e && e.stack)); } catch (e2) {} } }
      return sd.apply(this, arguments); };
    return L; };
}
