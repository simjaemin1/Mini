#!/usr/bin/env node
// T2416 할 일 1 — 저장 세계 사본을 진짜 존으로 띄워 하루 마감을 한 번 돌리고, 그때 선 부탁의 값 부품을 적는다(asklog.js).
//   node root.js <세계 db> <날> <낼 jsonl> [포트] [띄운 뒤 첫 마을 자정까지 초 = 60] [돌릴 초 = 300]
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process'), ROOT = path.join(__dirname, '..', '..'), [DB, DAYN, OUT, PORT = '3120', LEAD = '60', SEC = '300'] = process.argv.slice(2);
const TMP = OUT + '.db', DAY = require(path.join(ROOT, 'server/zone-config')).WORLD.dayLengthMs; fs.copyFileSync(DB, TMP); 
// 하루 마감은 마을마다 현지 자정(T731 · 기점에서 하루의 1 − 0.2834 = 가장 이른 동 광산1 · 동 → 서 약 156초)에 돈다 — 그 LEAD 초 앞에서 띄운다(낼 파일은 새 이름으로)
const epoch = Math.round(Date.now() + +LEAD * 1000 - (+DAYN + 1 - 0.2834) * DAY);
const z = spawn('node', [path.join(ROOT, 'server/zone.js')], { cwd: ROOT, stdio: ['ignore', fs.openSync(OUT + '.log', 'w'), fs.openSync(OUT + '.log', 'a')], env: Object.assign({}, process.env, { PORT, ZONE_ID: 'hanbando', DB_PATH: TMP, CENTRAL_URL: 'http://localhost:1', ENABLE_BANDITS: '0', ENABLE_WILDLIFE: '0', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0', T2416_LOG: OUT,
  E2E_WORLD_EPOCH: String(epoch), NODE_OPTIONS: `-r ${path.join(ROOT, 'scripts/lib-epoch-pin.js')} -r ${path.join(__dirname, 'asklog.js')}` }) });
setTimeout(() => { z.kill('SIGTERM'); setTimeout(() => { z.kill('SIGKILL'); process.exit(0); }, 8000); }, +SEC * 1000);
