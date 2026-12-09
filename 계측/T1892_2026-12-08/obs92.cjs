// T1892 서버 판틀 관찰기 — 읽기만(OBS92_FAKE 있을 때만 날 6 끝 장부에서 한 번 곳간을 덜어냄 · 제품 0) · 보고/T1870/obs.cjs 꼴
//   OBS92_OUT=<파일> · OBS92_ROOT=<트리> · OBS92_FAKE=wood|rice|char
//   줄 = [날, 마을, 사람, 식량 환산/사람, 굶어 죽음 누계, 통나무, 숯, 야금공, 떠남 누계, 부은 청동 누계, 제련 통나무 누계, 제련 숯 누계, 대장장이 · 농부 · 어부 · 채집 · 사냥 · 나무꾼]
if (process.env.SBC_HOOK === '1' && process.env.T577_OUT && process.env.OBS92_OUT) {
  const path = require('path'), fs = require('fs');
  const ROOTX = process.env.OBS92_ROOT; const OUT = process.env.OBS92_OUT + (process.env.OBS92_PID ? '.' + process.pid : ''), FAKE = process.env.OBS92_FAKE || '';
  const Ev = require(path.join(ROOTX, 'server', 'events')); const mk = Ev.createLedger;
  const rows = []; let last = -1, EC = null, fake = null, names = null;
  const SMJ = { smith: 1, weaponsmith: 1, armorsmith: 1 };
  Ev.createLedger = function () { const L = mk.apply(this, arguments); const sd = L.scanDay;
    L.scanDay = function (world, day) {
      try { const d = day | 0;
        if (d !== last && (world.villages || []).length > 1) { last = d;
          if (!EC) EC = require(path.join(ROOTX, 'sim', 'economy-sim.js'));
          if (!names) names = world.villages.map((v) => v.name);
          if (FAKE && d === 6 && !fake) { const vs = world.villages.filter((v) => (v.npcs || []).length > 0); const sm = (v) => (v.npcs || []).filter((p) => SMJ[p && p.currentJob]).length;
            let v = null, key = null, amt = Infinity, why = '';
            if (FAKE === 'wood') { key = 'wood'; v = vs.filter((x) => sm(x) > 0 && (x.storage.wood || 0) > 0).sort((a, b) => (b.storage.wood || 0) - (a.storage.wood || 0))[0]; why = '야금공 있는 마을 가운데 통나무 가장 많은 곳'; if (!v) { v = vs.slice().sort((a, b) => (b.storage.wood || 0) - (a.storage.wood || 0))[0]; why = '야금공 있는 마을에 통나무 0 → 통나무 가장 많은 마을'; } }
            if (FAKE === 'rice') { key = 'rice'; amt = 40; v = vs.slice().sort((a, b) => (b.storage.rice || 0) - (a.storage.rice || 0))[0]; why = '쌀 가장 많은 마을'; }
            if (FAKE === 'char') { key = 'charcoal'; v = vs.slice().sort((a, b) => (b.storage.charcoal || 0) - (a.storage.charcoal || 0))[0]; why = '숯 가장 많은 마을'; if (v && !(v.storage.charcoal > 0)) { key = 'stone'; amt = 10; v = vs.slice().sort((a, b) => b.npcs.length - a.npcs.length)[0]; why = '숯 있는 마을 0 → 가장 큰 마을 돌 10'; } }
            const have = (v && v.storage && v.storage[key]) || 0, take = Math.min(amt, have); if (v) v.storage[key] = have - take;
            fake = { d, v: v && v.name, pop: v && v.npcs.length, sm: v && sm(v), key, have, take, why }; }
          for (let i = 0; i < world.villages.length; i++) { const v = world.villages[i]; const n = (v.npcs || []).length; const j = [0, 0, 0, 0, 0, 0]; let s = 0;
            for (const p of v.npcs || []) { const k = p && p.currentJob; if (SMJ[k]) s++; const x = { smith: 0, farmer: 1, fisher: 2, forager: 3, hunter: 4, lumberjack: 5 }[k]; if (x != null) j[x]++; }
            let fe = null; try { fe = n ? +(EC.totalFoodEquivalent(v) / n).toFixed(2) : null; } catch (e) {}
            const st = v.storage || {};
            rows.push([d, i, n, fe, v._fdDeadTot || 0, +(st.wood || 0).toFixed(2), +(st.charcoal || 0).toFixed(2), s, v._emigTot || 0, +(v._bronzeWeaponMade || 0).toFixed(2), +(v._smeltFuelWood || 0).toFixed(2), +(v._smeltFuelCh || 0).toFixed(2), j]); }
        } } catch (e) { if (!globalThis.__e92) { globalThis.__e92 = 1; try { fs.writeFileSync(OUT + '.err', String(e && e.stack)); } catch (e2) {} } }
      return sd.apply(this, arguments); };
    return L; };
  process.on('exit', () => { try { fs.writeFileSync(OUT, JSON.stringify({ names, fake, rows })); } catch (e) {} });
}
