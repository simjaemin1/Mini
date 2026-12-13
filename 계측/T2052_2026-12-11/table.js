// T2052 표 — node table.js <판 이름…>(예 a2-1020-400) · /tmp/t2052/<이름>{.obs.json, /sbc-*/sbc-<시드>.{json,log,fd-deaths.json}}
const fs = require('fs'), R = '/tmp/t2052';
for (const n of process.argv.slice(2)) {
  const [arm, seed, days] = n.split('-'); const dir = fs.readdirSync(R + '/' + n).find((x) => x.startsWith('sbc-')); const P = `${R}/${n}/${dir}/sbc-${seed}`;
  const j = JSON.parse(fs.readFileSync(P + '.json')), fd = JSON.parse(fs.readFileSync(P + '.fd-deaths.json')), log = fs.readFileSync(P + '.log', 'utf8');
  const war = (log.match(/전쟁 day \d+: 선포 (\d+)\[[^\]]*\] 전투 (\d+)\([^)]*\) 사상 (\d+)/g) || []).pop() || '';
  const w = war.match(/선포 (\d+).*전투 (\d+).*사상 (\d+)/) || [];
  const loot = ((log.match(/도적 day \d+:[^\n]*약탈 누계 (\d+)/g) || []).pop() || '').match(/약탈 누계 (\d+)/);
  const dep = (log.match(/캐러밴#\d+ 출발/g) || []).length;
  let o = null; try { o = JSON.parse(fs.readFileSync(`${R}/${n}.obs.json`)); } catch (e) {}
  const cpu = []; if (o) for (let a = 0; a < o.days.length; a += 100) { const s = o.days.slice(a, a + 100); cpu.push(Math.round(s.reduce((x, y) => x + y.cpu, 0) / s.length)); }
  const kw = o && o.days[o.days.length - 1].kw;
  const firstEmpty = o ? (o.days.find((d) => d.empty > 0) || {}).d : null;
  console.log(JSON.stringify({ n, pop: j.eight.pop, fd: fd.fdDeadTot, empty: j.empty, dissolved: j.dissolved, war: w.slice(1).map(Number), loot: loot ? +loot[1] : null, dep, lootRate: loot ? +(100 * loot[1] / dep).toFixed(2) : null, cpuPer100: cpu, kwMed: kw ? kw.med : null, kwMax: kw ? kw.max : null, firstEmpty }));
}
