#!/usr/bin/env node
'use strict';
// (@regress 없음 — T1869 탐침 · 제품 0) 지붕 아래 판정 세 자리(상자 자리 · 불 지붕 몫 · 바닥 걸음)가 플레이어 곁 ↔ 1,200 px 밖 ↔ 접속 없음에서 무엇으로 서나.
//   존을 ENABLE_VILLAGES=0 으로 싣고(메모리 안 글자 덧붙임으로 내부 함수를 꺼냄 · 제품 파일 무변) 마을 움집(바닥 행 `hut` 태그 6×4) 하나 · 그 안 상자 · 불을 놓는다.
//   쓰기: node 계측/T1869_2026-12-07/t1869-probe.js
const path = require('path'), fs = require('fs'), Module = require('module');
const ROOT = path.resolve(__dirname, '..', '..');
require(path.join(ROOT, 'scripts', 'lib-port')).noCentral();
const ZF = path.join(ROOT, 'server', 'zone.js');
const c0 = Module.prototype._compile;
Module.prototype._compile = function (src, file) {
  if (file === ZF) src += '\nmodule.exports.__t1869 = () => ({ buildings, players, chunkManager, updateActiveChunks, rebuildSpatialIndex, _placeKeyOfBuilding, _t1438Roof, _t1536FloorWalk, isIndoorAt, Rooms, BUILDING_SIZE });\n';
  return c0.call(this, src, file);
};
const TMP = require(path.join(ROOT, 'scripts', 'lib-tmp')).dir('t1869') + '/w.db';
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require(path.join(ROOT, 'scripts', 'lib-port')).port(38790)), DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
const Z = require(ZF).__t1869();
const S = Z.BUILDING_SIZE, hx = 2000, hy = 2000, R = [hx - 5, hy - 5, hx, hy - 2];
const add = (id, type, cx, cy, data) => { const b = { id, type, x: cx * S + S / 2, y: cy * S + S / 2, floor: 0, data: Object.assign({ floor: 0 }, data || {}) }; Z.buildings.set(id, b); Z.chunkManager.insertBuilding(b); return b; };
for (let x = R[0]; x <= R[2]; x++) for (let y = R[1]; y <= R[3]; y++) add(`f_${x}_${y}`, 'floor', x, y, { hut: R.slice() });
const chest = add('chest1', 'chest', hx - 3, hy - 4, {}), fire = add('fire1', 'campfire', hx - 2, hy - 3, {}), chestOut = add('chest2', 'chest', hx - 3, hy + 3, {});
const pc = { cx: hx - 3, cy: hy - 4 };
function state(tag, px, py) {
  for (const k of [...Z.players.keys()]) if (String(k).startsWith('t1869')) Z.players.delete(k);
  if (px != null) Z.players.set('t1869pl', { pid: 't1869pl', isNpc: false, hp: 100, x: px, y: py, floor: 0, inventory: {} });
  Z.updateActiveChunks(); Z.rebuildSpatialIndex(); const nAct = Z.chunkManager ? null : null;
  return { tag, chest: Z._placeKeyOfBuilding(chest), chestYard: Z._placeKeyOfBuilding(chestOut), fireRoof: Z._t1438Roof(fire, Z.isIndoorAt(fire)), floorWalk: Z._t1536FloorWalk(pc.cx, pc.cy, 0), indoorAtChest: Z.isIndoorAt(chest) };
}
const C = { x: chest.x, y: chest.y };
const out = [state('곁(상자 48 px)', C.x + 48, C.y), state('1,200 px 밖(4,000 px)', C.x + 4000, C.y), state('접속 없음', null, null)];
console.log = _l;
console.log(JSON.stringify(out, null, 1));
process.exit(0);
