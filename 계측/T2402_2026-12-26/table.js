'use strict';
// T2402 계측(제품 무변) — 부탁 종류마다, 그 부탁이 받는 품목 하나하나를 신선도 1 · 0.6 · 0.3 · 0 으로 열 개 냈을 때: 받는가 · 삯 · 곳간에 드는 단위 · 장부 나이. 거래소 · 기부 문의 답과 맞댐. 진짜 존 함수.
//   쓰는 법: node 계측/T2402_2026-12-26/table.js [나무 자리] [낼 파일(전부 · tsv)]   (네 조각으로 나눠 나란히 돈다 — 한 존에서 거래를 거듭할수록 한 번이 느려진다)
const path = require('path'), fs = require('fs'), R = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), S = (f) => require(path.join(R, f));
const SH = process.env.T2402_SH;
if (SH == null) {
  const out = process.argv[3] || path.join(require('os').tmpdir(), `t2402-${process.pid}.tsv`), cp = require('child_process'), parts = [];
  Promise.all([0, 1, 2, 3].map((i) => new Promise((done) => cp.spawn(process.execPath, [__filename, R, `${out}.${i}`], { env: Object.assign({}, process.env, { T2402_SH: String(i) }), stdio: 'inherit' }).on('close', done)))).then(() => {
    let head = ''; for (let i = 0; i < 4; i++) { const t = fs.readFileSync(`${out}.${i}`, 'utf8').trim().split('\n'); head = t.shift(); parts.push(...t); fs.unlinkSync(`${out}.${i}`); }
    parts.sort((a, b) => (a.split('\t').slice(0, 2).join() < b.split('\t').slice(0, 2).join() ? -1 : a.split('\t').slice(0, 2).join() > b.split('\t').slice(0, 2).join() ? 1 : 0));
    fs.writeFileSync(out, [head].concat(parts).join('\n') + '\n');
    const hole = {}; for (const l of parts) { const [res, it, , f, n, , , e, gn, , , xn] = l.split('\t'); if (f === '안 상함') continue; const o = hole[res] || (hole[res] = { items: new Set(), bad: new Set(), age: new Set(), gb: 0, xb: 0 }); o.items.add(it);
      if (f === '0') { if (+n > 0) o.bad.add(it); if (+gn > 0) o.gb++; if (+xn > 0) o.xb++; } else if (f !== '1' && +n > 0 && !e.split('+').every((s) => s === `${it}:f${f}`)) o.age.add(it); }
    const V = Object.values(hole), sum = (g) => V.reduce((a, o) => a + g(o), 0), say = (x) => (x.size ? ` ✗ ${[...x].slice(0, 6).join(' ')}` : '');
    console.log('부탁 · 상하는 품목 수 · 다 상한 것을 받는 품목 수 · 반쯤 상한 것의 나이가 안 따라가는 품목 수');
    for (const [k, o] of Object.entries(hole)) if (o.bad.size || o.age.size) console.log(`  ${k}: ${o.items.size} · ${o.bad.size}${say(o.bad)} · ${o.age.size}${say(o.age)}`);
    console.log(`나머지 부탁은 0 · 0. 합(부탁 × 품목 짝 ${sum((o) => o.items.size)}): 다 상한 것을 부탁이 받음 ${sum((o) => o.bad.size)} · 기부가 받음 ${sum((o) => o.gb)} · 거래소가 받음 ${sum((o) => o.xb)} · 나이 안 따라감 ${sum((o) => o.age.size)} · 안 상하는 품목 ${parts.filter((l) => l.split('\t')[3] === '안 상함').length}`);
  });
  return;
}
S('scripts/lib-port').noCentral();
const TMP = path.join(S('scripts/lib-tmp').dir('t2402tab'), `w-${process.pid}.db`);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(S('scripts/lib-port').port(39996 + 2 * SH)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_MAX: '2' });
(async () => {
  const _l = console.log; console.log = console.warn = console.error = () => {};
  const H = S('server/zone.js').__testBind(), SV = H.SimVillages, Sp = S('server/spoil.js'), GL = S('server/granary-lots.js'), Ev = S('server/events.js');
  for (let i = 0; i < 100 && !(SV.eventLedger && (SV.clientVillages() || []).length); i++) await new Promise((r) => setTimeout(r, 100));
  H.__e2eFreezeZoneDay(true);
  const C = (t) => t * 32 + 16, v = SV.clientVillages()[0], vil = SV.villageByDbId(v.id), L = SV.eventLedger, D = L.deliverable, sto = vil.econ.storage, M = SV.playerVillageDepositMap(), got = [];
  let seq = 0;
  const man = (inv) => { const id = 'h' + seq++; return { pid: id, playerId: id, id, name: '손님', persistent: false, x: C(v.cx), y: C(v.cy), floor: 0, isNpc: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: inv, toolItems: [], equipment: [], equipSlots: {}, equipped: null, craftSkill: {}, oreLedger: {}, oreCarry: {}, dishes: [], lots: {}, vx: 0, vy: 0, lastAttackAt: 0, lastRangedAt: 0, vp: 0, ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } }; };
  const run = (f) => { const n = got.length; let e = ''; try { f(); } catch (x) { e = '!' + x.message; } return got.slice(n).filter((x) => x.type === 'notice').map((x) => x.text).join(' | ') + e; };
  const clear = () => { for (const r of L.board(v.id)) L.claim(v.id, r.item, 1e9); };
  const mk = (it, f) => { const p = man({ [it]: 10 }); if (H.Lots.isLot(it)) { H.Lots.reconcile(p, it, p.inventory, H.zoneGameDay()); for (const r of H.Lots.of(p, it)) r.e = (1 - f) * Sp.shelfOf(it); } return p; };
  const N = (x) => +(+x || 0).toFixed(3), rows = [], s0 = Object.assign({}, sto);   // 판마다 곳간을 처음 꼴로 되돌린다(앞 판의 물건이 쌓이면 시세 셈이 느려진다)
  let idx = 0;
  for (const res of [...D.items.keys()].sort()) for (const it of Ev.requestItems(D, res)) {
    if (idx++ % 4 !== +SH) continue;
    const lot = H.Lots.isLot(it);
    for (const f of lot ? [1, 0.6, 0.3, 0] : [1]) {
      const one = (door) => {
        clear(); for (const k of Object.keys(sto)) if (sto[k] !== (s0[k] || 0)) sto[k] = s0[k] || 0; sto[res] = 0; const rew = res === 'stone' ? 'wood' : 'stone'; sto[rew] = 5000; GL.sync([vil.econ]);
        if (door === 'ask') L.loadRequest(v.id, { item: res, qty: 1000, filled: 0, rewItem: rew, rewQty: 4000, day: 0 });
        const p = mk(it, f), t = run(() => (door === 'ask' ? H.tryVillageDeliver(p, v.id, res, undefined) : door === 'give' ? H.tryVillageDonate(p, v.id, { [it]: 10 }) : H.tryVillageTradeExec(p, v.id, M[it] || it, rew, 10)));
        const col = door === 'ask' ? res : (M[it] || res), rec = (GL.ledger(vil.econ, col) || []).filter((r) => r.u > 1e-6);
        return { n: 10 - (p.inventory[it] || 0), rew: p.inventory[rew] || 0, u: N(sto[col]), e: rec.length ? rec.map((r) => `${r.it || '(이름 없음)'}:f${r.f0 == null ? '-' : N(r.f0)}`).join('+') : '-', t };
      };
      const a = one('ask'), g = one('give'), x = one('trade');
      rows.push([res, it, H.ITEM_LABEL_SERVER ? H.ITEM_LABEL_SERVER[it] || '' : '', lot ? f : '안 상함', a.n, a.rew, a.u, a.e, g.n, g.u, g.e, x.n, x.rew, a.t, g.t, x.t]);
    }
  }
  clear();
  fs.writeFileSync(process.argv[3], ['부탁\t품목\t이름\t신선도\t부탁 받은 수\t삯\t곳간 단위\t장부\t기부 받은 수\t기부 단위\t기부 장부\t거래소 받은 수\t거래소 삯\t부탁 글\t기부 글\t거래소 글'].concat(rows.map((r) => r.join('\t'))).join('\n') + '\n');
  process.exit(0);
})().catch((e) => { process.stdout.write(e.stack + '\n'); process.exit(1); });
