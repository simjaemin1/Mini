// T2446 — 붕어 · 피라미 · 잉어를 건조대 · 절임에 걸어 받기까지 + 굽기까지(진짜 존 · 하루 2초) — 켬 ↔ 끔(T2404_FISH_LOT=0)
'use strict';
const path = require('path'), fs = require('fs'), ROOT = path.join(__dirname, '../..'), DB = `/tmp/t2446r-${process.pid}.db`;
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: process.env.T2404_FISH_LOT === '0' ? '39448' : '39447', DB_PATH: DB, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_DAY_MS: '2000', CRAFT_COOK_MS: '100' });
const L = console.log; console.log = console.warn = console.error = () => {};
(async () => {
  const H = require(ROOT + '/server/zone.js').__testBind(), Sp = H.Spoil, zz = (ms) => new Promise((r) => setTimeout(r, ms)); let q = 0;
  L('규칙', JSON.stringify(Object.fromEntries(Object.entries(Sp.PRESERVE).filter(([, r]) => /fish/.test(JSON.stringify(r.from))).map(([k, r]) => [k, { kind: r.kind, days: r.days, needs: r.needs }]))));
  const one = async (it, key, kind, f, n) => {
    const msgs = [], p = { pid: 'r' + q, playerId: 'r' + q, name: '손', persistent: false, x: 5000 + 400 * (q % 8), y: 5000 + 400 * Math.floor(q++ / 8), vx: 0, vy: 0, floor: 0, hp: 100, maxHp: 100, hunger: 40, thirst: 100, inventory: { [it]: n, salt: 9, wood: 9, twig: 9 }, equipment: [], equipSlots: {}, craftSkill: {}, dishes: [], toolItems: [], oreLedger: {}, oreCarry: {}, lots: {}, ws: { readyState: 1, send: (s) => msgs.push(JSON.parse(s)) } };
    H.Body.ensure(p); H.Lots.reconcile(p, it, p.inventory, H.zoneGameDay()); for (const r of H.Lots.of(p, it)) r.e = (1 - f) * Sp.shelfOf(it);
    const b = { id: 'b' + q, dbId: null, type: kind, ownerId: p.playerId, ownerName: '손', x: p.x + 20, y: p.y, data: {} }; H.buildings.set(b.id, b); await zz(1500);   // 시설 색인이 새 건물을 볼 때까지
    H.Lots.of(p, it).forEach((r) => { r.t = H._t1118T ? H._t1118T(Date.now()) : r.t; r.e = (1 - f) * Sp.shelfOf(it); });
    if (key === 'cook') H.doCook(p, 'grilled_' + it); else H.doPreserve(p, key, n);
    const note = (msgs.filter((m) => m.type === 'notice').pop() || {}).text, j = (b.data.queue || [])[0];
    if (j) { await zz(j.doneAt - Date.now() + 80); H.doCraftCollect(p, b.id); }
    const got = Object.keys(p.inventory).filter((k) => k !== it && !/^(salt|wood|twig)$/.test(k) && p.inventory[k] > 0).map((k) => `${H.ITEM_LABEL_SERVER ? H.ITEM_LABEL_SERVER[k] : k} ${p.inventory[k]} 신선 ${H.Lots.of(p, k).map((r) => Sp.freshnessOf(k, Sp.exposureOf(r, H.zoneGameDay())).toFixed(2)).join('/')}`);
    H.buildings.delete(b.id);
    return [it, key, f, '남은 날것 ' + (p.inventory[it] || 0), got.join(',') || '-', note].join('\t');
  };
  const kindOf = { dry_fish: 'drying_rack' }, jobs = [];
  for (const [k, r] of Object.entries(Sp.PRESERVE)) if (/fish/.test(k)) for (const it of ['crucian', 'minnow', 'carp']) for (const f of [1, 0.5, 0]) jobs.push(() => one(it, k, kindOf[k] || Object.keys(H.Facility.FACILITIES).find((t) => (H.Facility.FACILITIES[t].does || H.Facility.FACILITIES[t].kinds || []).includes(r.kind)) || r.facility || (r.kind === 'tool' ? 'workbench' : 'campfire'), f, 3));
  for (const it of ['crucian', 'minnow', 'carp']) for (const f of [1, 0.5, 0]) jobs.push(() => one(it, 'cook', 'campfire', f, 1));
  for (const x of await Promise.all(jobs.map((j) => j().catch((e) => e.stack)))) L(x);
  for (const s of ['', '-wal', '-shm']) try { fs.unlinkSync(DB + s); } catch (e) {}
  process.exit(0);
})().catch((e) => { process.stdout.write(String(e.stack)); process.exit(1); });
