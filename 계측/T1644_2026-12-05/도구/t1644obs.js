// @harness-only
// [T1644 관찰기 — 읽기만 · 세계 0 · 주사위 0] t1460hook · t1496x · t1533x 뒤에 싣는다(NODE_OPTIONS --require · `T577_OUT` 이 있을 때만 깬다).
//   econ 장부 `scanDay` 뒤(t1592death 와 같은 자리) 마을마다 하루 한 줄을 쌓는다 — 마을 구조에 아무것도 쓰지 않고, 읽기만 한다.
//   · 출생 = 명부에 새로 든 id(전에 빠진 적 없는 것) · 들어옴(back) 은 따로 · 죽음 갈래 = econ 누계 증분:
//       fd = `_fdDeadTot`(굶어 죽음 · 빚 판 `economy-sim.js` ~6773) · nat = `_natDeadTot`(늙음 ~1902) ·
//       formula = `_deadTot` − fd − nat (= "식의 죽음" · 기아 사망 고리 `while (_dPAccum <= -1)` ~6735 — 출생 빚 → 가장 늙은 한 명)
//       war = `_warDeadTot`(deadTot 밖) — T1592death 의 '인구식 기근 고리' 와 같은 셈.
//   · K = `v._kDbg` {slot, prod, fuel}(`economy-sim.js:6590` — econ 이 날마다 이미 써 둔 칸을 읽는다) · 가장 낮은 것 kmin: 0 자리 · 1 생산 · 2 땔감
//       (T1373_HOME_CAP=1 이면 자리를 뺀다 — 6592 와 같은 규칙).
//   · 약탈 장부 raid = [날, 피해 마을, 맞은편 마을, 품목, 양, 단 id] — `world.onBanditLoot` 를 인자 · 반환 그대로 감싸 읽는다.
//   · 행상 피살 kill = [날, 마을(행상 집), 그날 늘어난 수] — `v.tradeStats.tradersKilled` 증분.
//   끝 · 30날마다 `<T577_OUT>.t1644.json`: { cols, names, days[], v:[마을마다 {bi,back,fd,nat,frm,war,pop,slot,prod,fuel,kmin}], raid, kill, totals, deadTotSum, popEnd }
'use strict';
if (process.env.T577_OUT) {
  const path = require('path'), fs = require('fs');
  const ROOT = process.env.T1404_ROOT || process.cwd(), OUT = process.env.T577_OUT;
  const Ev = require(path.join(ROOT, 'server', 'events'));
  const HOMECAP = process.env.T1373_HOME_CAP === '1';
  const F = ['bi', 'back', 'fd', 'nat', 'frm', 'war', 'pop', 'slot', 'prod', 'fuel', 'kmin', 'kill'];
  const X = { names: null, days: [], v: null, raid: [], kill: [] };
  let depth = 0, wraps = 0, prev = null, prevC = null, prevK = null, gone = new Set(), seen = new Set(), lastDay = -1, wrapped = null, deadSum = 0, popEnd = null;
  const r1 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 10) / 10;
  const C = (v) => [+v._deadTot || 0, +v._fdDeadTot || 0, +v._natDeadTot || 0, +v._warDeadTot || 0];
  const wrap = (world) => {
    if (typeof world.onBanditLoot === 'function' && wrapped !== world.onBanditLoot) {
      const orig = world.onBanditLoot;
      const BS = () => { const m = require.cache[path.join(ROOT, 'server', 'bandits.js')]; return m && m.exports; };
      const w = function (victim, other, res, amt, day, gang) {
        if (depth > 0) return orig.apply(this, arguments);   // 겹쳐 감싸졌어도 가장 바깥 한 번만 적는다
        depth++; try {
        let l0 = null; try { const B = BS(); l0 = B && B.stats ? B.stats().loot : null; } catch (e) {}
        const ret = orig.apply(this, arguments);
        try { const B = BS(), l1 = B && B.stats ? B.stats().loot : null; if (l0 != null && l1 > l0) X.raid.push([day | 0, victim && victim.name, other && other.name, res, r1(+amt), gang && gang.id != null ? gang.id : null]); } catch (e) {}   // 장부(stats.loot)가 는 호출만 = 진짜 약탈
        return ret;
        } finally { depth--; }
      };
      world.onBanditLoot = w; wrapped = w; wraps++;
    }
  };
  const row = (world, day) => {
    const V = world.villages; if (!V) return;
    wrap(world);
    const cur = V.map((v) => { const s = new Set(); for (const p of (v.npcs || [])) s.add(p.id); return s; });
    const cc = V.map(C), kk = V.map((v) => (v.tradeStats && +v.tradeStats.tradersKilled) || 0);
    if (!X.v) { X.names = V.map((v) => v.name); X.v = V.map(() => { const o = {}; for (const f of F) o[f] = []; return o; }); }
    if (prev) {
      X.days.push(day);
      for (let i = 0; i < V.length; i++) {
        const o = X.v[i]; if (!o) continue;
        const a = prev[i] || new Set(), b = cur[i], c0 = prevC[i] || [0, 0, 0, 0], c1 = cc[i];
        let bi = 0, back = 0;
        for (const id of b) if (!a.has(id)) { if (gone.has(id)) { back++; gone.delete(id); } else bi++; }
        for (const id of a) if (!b.has(id)) gone.add(id);
        const dd = c1[0] - c0[0], fd = c1[1] - c0[1], nat = c1[2] - c0[2], war = c1[3] - c0[3];
        const kd = kk[i] - ((prevK && prevK[i]) || 0);
        const D = V[i]._kDbg || {}, sl = HOMECAP ? Infinity : (+D.slot), pr = +D.prod, fu = +D.fuel;
        let kmin = null; { let m = Infinity; [[0, sl], [1, pr], [2, fu]].forEach(([j, x]) => { if (x < m) { m = x; kmin = j; } }); if (!isFinite(m)) kmin = null; }
        o.bi.push(bi); o.back.push(back); o.fd.push(fd); o.nat.push(nat); o.frm.push(Math.max(0, dd - fd - nat)); o.war.push(war); o.pop.push(b.size);
        o.slot.push(r1(+D.slot)); o.prod.push(r1(pr)); o.fuel.push(r1(fu)); o.kmin.push(kmin); o.kill.push(kd);
        if (kd > 0) X.kill.push([day, i, kd]);
      }
    }
    prev = cur; prevC = cc; prevK = kk; popEnd = cur.map((s) => s.size);
    deadSum = cc.reduce((a, c) => a + c[0], 0);
  };
  const dump = () => {
    try {
      const sum = (f) => X.v ? X.v.reduce((a, o) => a + o[f].reduce((x, y) => x + y, 0), 0) : 0;
      fs.writeFileSync(OUT + '.t1644.json', JSON.stringify({ cols: { v: F, kmin: ['slot', 'prod', 'fuel'], raid: ['day', 'victim', 'other', 'res', 'amt', 'gang'], kill: ['day', 'vil', 'n'] }, homecap: HOMECAP,
        names: X.names, days: X.days, v: X.v, raid: X.raid, kill: X.kill, lastDay,
        totals: { bi: sum('bi'), back: sum('back'), fd: sum('fd'), nat: sum('nat'), frm: sum('frm'), war: sum('war'), kill: sum('kill'), raid: X.raid.length, wraps }, deadTotSum: deadSum, popEnd: popEnd ? popEnd.reduce((a, b) => a + b, 0) : null }));
    } catch (e) {}
  };
  const mk = Ev.createLedger;
  Ev.createLedger = function () {
    const Lg = mk.apply(this, arguments), sd = Lg.scanDay;
    Lg.scanDay = function (world, day) {
      const r = sd.apply(this, arguments);
      try { if ((day | 0) !== lastDay) { lastDay = day | 0; row(world, lastDay); if (lastDay % 30 === 0) dump(); } } catch (e) {}
      return r;
    };
    return Lg;
  };
  process.on('exit', () => dump());
}
