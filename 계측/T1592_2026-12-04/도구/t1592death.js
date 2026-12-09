// [T1592 관찰기 — 읽기만 · 세계 0] t1460hook.js · t1496x.js · t1533x.js 뒤에 싣는다(NODE_OPTIONS --require · `T577_OUT` 이 있을 때만 깬다).
//   날마다(econ 장부 `scanDay` 뒤 — t1533x 와 같은 자리) econ 마을 명부(`world.villages[].npcs`)를 이전 날과 견줘:
//     · 빠진 사람(rm)  = [날, 마을 번호, id, 직업, 나이, 까닭]  — 까닭은 그 마을 그날 econ 누계 증분(`_fdDeadTot` 굶음 · `_natDeadTot` 늙음 ·
//         `_deadTot` − 둘 = 인구식 기근 고리 · `_warDeadTot` 전사 · `_emigTot` 떠남)으로 가른다. 한 마을 그날에 까닭이 둘 이상이면 'mix'(칸 구성은 `vd` 에).
//         증분으로 못 채운 나머지 = 'out'(도적 전환 · 이탈 · 포로 · 원정 · 이주 등 — 도적 층 증분은 `bd` 날 줄에서 가른다).
//     · 는 사람(add)   = [날, 마을 번호, id, 직업, 나이, 'birth'|'back'] — 'back' = 전에 빠졌던 id 가 다시 든 것(이주 · 합류 · 복귀).
//     · vd = 까닭이 둘 이상이었던 마을-날 [날, 마을, 빠진 수, fd, nat, rest, war, emig, out]
//     · day = [날, 인구, 누계 출생, 누계 add-back, 누계 deadTot, 누계 fd, 누계 nat, 누계 war, 누계 emig, 누계 out, 도적 stats(conv exo loot starve disband supDead), 단원 합, 단 수]
//   끝에 `<T577_OUT>.t1592.json` — 위 줄들 · 마을 이름 · 시작 인구 · 끝 인구 · deadTot 합(판 JSON 과 맞출 값) · 도적 stats 전체.
'use strict';
if (process.env.T577_OUT) {
  const path = require('path'), fs = require('fs');
  const ROOT = process.env.T1404_ROOT || process.cwd(), OUT = process.env.T577_OUT;
  const Ev = require(path.join(ROOT, 'server', 'events'));
  const BS = () => { const m = require.cache[path.join(ROOT, 'server', 'bandits.js')]; return m && m.exports; };
  const X = { names: null, pop0: null, rm: [], add: [], vd: [], day: [], banditLog: null };
  let prev = null, prevC = null, gone = new Map(), lastDay = -1, cum = { birth: 0, back: 0, rm: 0 };
  const C = (v) => [+v._deadTot || 0, +v._fdDeadTot || 0, +v._natDeadTot || 0, +v._warDeadTot || 0, +v._emigTot || 0];
  const row = (world, day) => {
    const V = world.villages; if (!V) return;
    const cur = V.map((v) => { const m = new Map(); for (const p of (v.npcs || [])) m.set(p.id, p); return m; });
    const cc = V.map(C);
    if (!prev) { X.names = V.map((v) => v.name); X.pop0 = cur.reduce((a, m) => a + m.size, 0); prev = cur; prevC = cc; X.pop0day = day; }
    else {
      for (let i = 0; i < V.length; i++) {
        const a = prev[i] || new Map(), b = cur[i], c0 = prevC[i] || [0, 0, 0, 0, 0], c1 = cc[i];
        const dd = c1[0] - c0[0], fd = c1[1] - c0[1], nat = c1[2] - c0[2], war = c1[3] - c0[3], em = c1[4] - c0[4];
        const rest = Math.max(0, dd - fd - nat);
        const rmv = []; for (const [id, p] of a) if (!b.has(id)) rmv.push(p);
        if (rmv.length) {
          const ex = fd + nat + rest + war + em, out = Math.max(0, rmv.length - ex);
          const kinds = [['fd', fd], ['nat', nat], ['rest', rest], ['war', war], ['emig', em], ['out', out]].filter((x) => x[1] > 0);
          const lab = kinds.length === 1 ? kinds[0][0] : 'mix';
          if (kinds.length > 1) X.vd.push([day, i, rmv.length, fd, nat, rest, war, em, out]);
          for (const p of rmv) { X.rm.push([day, i, p.id, p.currentJob || p.job || '?', +p.age || 0, lab]); gone.set(p.id, [day, i]); }
          cum.rm += rmv.length;
        }
        for (const [id, p] of b) if (!a.has(id)) {
          const g = gone.get(id), k = g ? 'back' : 'birth';
          X.add.push([day, i, id, p.currentJob || p.job || '?', +p.age || 0, k]); if (g) { cum.back++; gone.delete(id); } else cum.birth++;
        }
      }
      prev = cur; prevC = cc;
    }
    const B = BS(), st = B && B.stats ? B.stats() : {}, gs = (B && B.gangs && B.gangs()) || [];
    const sum = (k) => cc.reduce((a, c) => a + c[k], 0);
    X.day.push([day, cur.reduce((a, m) => a + m.size, 0), cum.birth, cum.back, sum(0), sum(1), sum(2), sum(3), sum(4), cum.rm,
      [st.conv | 0, st.exo | 0, st.loot | 0, st.starve | 0, st.disband | 0, st.supDead | 0], gs.reduce((a, g) => a + (g.n | 0), 0), gs.length]);
  };
  const dump = () => {
    try {
      const B = BS();
      const st = B && B.stats ? Object.assign({}, B.stats(), { log: undefined }) : null;
      const lg = B && B.stats && B.stats().log; const w = prev ? prev.map((m) => m.size) : null;
      fs.writeFileSync(OUT + '.t1592.json', JSON.stringify({ cols: { rm: ['day', 'vil', 'id', 'job', 'age', 'why'], add: ['day', 'vil', 'id', 'job', 'age', 'kind'], vd: ['day', 'vil', 'n', 'fd', 'nat', 'rest', 'war', 'emig', 'out'],
        day: ['day', 'pop', 'birth', 'back', 'deadTot', 'fd', 'nat', 'war', 'emig', 'rm', 'bstat[conv,exo,loot,starve,disband,supDead]', 'members', 'gangs'] },
        names: X.names, pop0: X.pop0, pop0day: X.pop0day, popNow: w, popEnd: w ? w.reduce((a, b) => a + b, 0) : null, lastDay, rm: X.rm, add: X.add, vd: X.vd, day: X.day, bstats: st, blog: Array.isArray(lg) ? lg.slice(-4000) : null }));
    } catch (e) {}
  };
  const mk = Ev.createLedger;
  Ev.createLedger = function () {
    const Lg = mk.apply(this, arguments), sd = Lg.scanDay;
    Lg.scanDay = function (world, day) {
      const r = sd.apply(this, arguments);
      try { if ((day | 0) !== lastDay) { lastDay = day | 0; row(world, lastDay); if (lastDay % 20 === 0) dump(); } } catch (e) {}
      return r;
    };
    return Lg;
  };
  process.on('exit', () => dump());
}
