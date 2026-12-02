# T1526 표 — 33 ms 넘게 막은 일 전수 순위 (실시계만 · 손 셈 0 · `node scripts/t1526-table.js` 가 `packed.jsonl.gz` 만 읽어 낸다)

조각 = 긴 일 하나의 주인(게임 틱이면 그 틱의 가장 큰 몫: `close:<마감 조각>` · `villages:조각 밖`(마을 틱 문 안 조각 밖 몫) · `bandits.onGameTick` 등 틱 문 · `tick:body`(이동 · 결정 · 몹 · 방송 — 틱 문 밖) · 그 밖은 타이머 건 자리 · `ws:<종류>` · `http:<경로>` · `untracked:<맨 바깥 함수>`). 한 시간에 막은 초 = 그 조각 긴 일 ms 의 합 ÷ 판 시간(존이 선 때 → 끝 SIGTERM). 무엇을 불렀나 = 샘플러(1 ms)가 그 일 안 표본의 절반 넘게 품은 제품 함수 가운데 가장 깊은 것(ms 합이 큰 것) · 요청 늦음 = 그 일과 겹친 봇 요청의 왕복 · 화면 멎음 = 걷는 봇 셋이 받은 틱 쪽지 사이 틈(50 ms 넘는 것)이 그 일과 겹친 것.

## §1 순위표 — 하루 24분(제품 기본 = 라이브 길이)

## 하루 24분 — `d24-all-off` (판 d24-han-off-1 · d24-han-off-2 · d24-nip-off-1 · 1.74시간 · 33 ms 넘는 일 79.8번/시간 · 막은 초 5.91초/시간)

| # | 조각 | 번/시간 | 가운데 ms | p99 | 가장 김 | 초/시간 | 무엇을 불렀나(가장 큰 몫) | 요청 늦음 가운데 · 가장 김 ms(n) | 화면 멎음 가운데 · 가장 김 ms | 가장 긴 판 · 날 |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `tick:body` | 27 | 40.6 | 369.1 | 369.1 | 1.82 | `activateChunk server/zone.js:959` — `function activateChunk(cx, cy) {` | 58 · 1996 (16) | 69 · 392 | d24-han-off-2 · 1 |
| 2 | `untracked:_acceptConnection server/zone.js:8388` (`async function _acceptConnection(ws, req, C) {`) | 5.2 | 62 | 315 | 315 | 0.66 | `wireOf server/streams.js:273` — `function wireOf(zoneId) {` | — · — (0) | 78 · 106 | d24-han-off-1 · — |
| 3 | `close:life:쉼표` | 13.2 | 38.1 | 83.2 | 83.2 | 0.59 | `isBlockedByWall server/zone.js:19831` — `function isBlockedByWall(newX, newY, oldX, oldY, playerFloor = 0, trac` | 136 · 300 (22) | 63 · 92 | d24-han-off-1 · 1 |
| 4 | `close:caravan_sync:cold` | 10.3 | 45.3 | 108.5 | 108.5 | 0.55 | `generateChunkResources server/chunk.js:659` — `function generateChunkResources(zoneId, biome, cx, cy, chunkSize, harv` | 1753 · 1996 (71) | 66 · 109 | d24-han-off-2 · 2 |
| 5 | `close:caravan_sync:resume` | 5.7 | 99.3 | 155.4 | 155.4 | 0.53 | `_walkResume server/villages.js:5640` — `function _walkResume(key, coarse, budgetMs) {` | 1753 · 1996 (36) | 109 · 171 | d24-nip-off-1 · 2 |
| 6 | `untracked:(anon) server/zone.js:21852` (`process.on('SIGTERM', () => gracefulShutdown('SIGT`) | 0.6 | 923.9 | 923.9 | 923.9 | 0.53 | `fin server/villages.js:23957` — `const fin = (why) => {` | — · — (0) | — · — | d24-han-off-2 · — |
| 7 | `close:events` | 4 | 72.7 | 211.9 | 211.9 | 0.42 | `ensureShelter server/villages.js:18524` — `function ensureShelter(vid, arrive) {` | 817 · 1996 (28) | 103 · 212 | d24-han-off-1 · 1 |
| 8 | `close:econ:trade` | 2.9 | 89 | 201.7 | 201.7 | 0.3 | `tickTradeV2Steps sim/economy-sim-v2.js:1989` — `function* tickTradeV2Steps(world, day) {` | 225 · 713 (5) | 117 · 209 | d24-han-off-1 · 1 |
| 9 | `villages:조각 밖` | 4.6 | 45.8 | 86 | 86 | 0.22 | `serializeEcon server/villages.js:1946` — `function serializeEcon(v) {` | 661 · 1945 (19) | 59 · 68 | d24-han-off-2 · 2 |
| 10 | `close:econ:head` | 1.1 | 61.8 | 61.8 | 61.8 | 0.07 | `computeShadowPrices sim/economy-sim-v2.js:995` — `function computeShadowPrices(v) {` | 47 · 47 (1) | 89 · 90 | d24-han-off-2 · 3 |
| 11 | `bandits.onGameTick` | 1.7 | 34.3 | 38.5 | 38.5 | 0.06 | `(anon) server/zone.js:20112` — `setInterval(() => {` | 71 · 71 (2) | 67 · 67 | d24-nip-off-1 · 1 |
| 12 | `wildlife.tick` | 1.1 | 61.8 | 61.8 | 61.8 | 0.06 | `_searchStep sim/path-core.js:351` — `function _searchStep(S, budget) {` | 45 · 45 (1) | 71 · 71 | d24-han-off-1 · 0 |
| 13 | `untracked:deprecate node:internal/util:175` | 1.1 | 51.1 | 51.1 | 51.1 | 0.05 | `deprecate node:internal/util:175` | — · — (0) | — · — | d24-han-off-1 · — |
| 14 | `close:econ:caravan` | 0.6 | 43.9 | 43.9 | 43.9 | 0.03 | `_caravanArrive sim/economy-sim-v2.js:2504` — `function _caravanArrive(world, c, day) {` | — · — (0) | 53 · 53 | d24-han-off-2 · 3 |
| 15 | `untracked:(garbage collector) :0` | 0.6 | 53.2 | 53.2 | 53.2 | 0.03 | `(garbage collector) :0` | 75 · 75 (2) | 63 · 63 | d24-han-off-2 · — |

## 하루 24분 — `d24-all-on` (판 d24-han-on-1 · d24-han-on-2 · d24-nip-on-1 · 1.74시간 · 33 ms 넘는 일 80.3번/시간 · 막은 초 6.31초/시간)

| # | 조각 | 번/시간 | 가운데 ms | p99 | 가장 김 | 초/시간 | 무엇을 불렀나(가장 큰 몫) | 요청 늦음 가운데 · 가장 김 ms(n) | 화면 멎음 가운데 · 가장 김 ms | 가장 긴 판 · 날 |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `tick:body` | 29.3 | 40.8 | 342.5 | 342.5 | 1.83 | `(anon) server/zone.js:20112` — `setInterval(() => {` | 39 · 97 (12) | 68 · 359 | d24-han-on-1 · 0 |
| 2 | `untracked:(anon) server/zone.js:21852` (`process.on('SIGTERM', () => gracefulShutdown('SIGT`) | 1.1 | 1007.9 | 1007.9 | 1007.9 | 1.08 | `fin server/villages.js:23957` — `const fin = (why) => {` | — · — (0) | — · — | d24-han-on-1 · — |
| 3 | `close:life:쉼표` | 14.3 | 39.5 | 110.2 | 110.2 | 0.72 | `isBlockedByWall server/zone.js:19831` — `function isBlockedByWall(newX, newY, oldX, oldY, playerFloor = 0, trac` | 184 · 267 (35) | 69 · 115 | d24-han-on-1 · 1 |
| 4 | `untracked:_acceptConnection server/zone.js:8388` (`async function _acceptConnection(ws, req, C) {`) | 4.6 | 49.9 | 304.5 | 304.5 | 0.61 | `wireOf server/streams.js:273` — `function wireOf(zoneId) {` | — · — (0) | 74 · 91 | d24-han-on-1 · — |
| 5 | `close:caravan_sync:cold` | 8.6 | 49.5 | 139.5 | 139.5 | 0.54 | `generateChunkResources server/chunk.js:659` — `function generateChunkResources(zoneId, biome, cx, cy, chunkSize, harv` | 1920 · 2259 (65) | 73 · 149 | d24-han-on-2 · 2 |
| 6 | `close:caravan_sync:resume` | 5.7 | 72.7 | 169.6 | 169.6 | 0.51 | `_walkResume server/villages.js:5640` — `function _walkResume(key, coarse, budgetMs) {` | 1842 · 2259 (41) | 86 · 184 | d24-nip-on-1 · 2 |
| 7 | `close:events` | 3.4 | 50.4 | 237.6 | 237.6 | 0.35 | `pickShelterSpot server/villages.js:18495` — `function pickShelterSpot(vid, arrive) {` | 787 · 2259 (29) | 199 · 238 | d24-han-on-1 · 1 |
| 8 | `villages:조각 밖` | 4 | 41.3 | 98.5 | 98.5 | 0.22 | `(anon) server/zone.js:20112` — `setInterval(() => {` | 873 · 2259 (19) | 70 · 80 | d24-han-on-2 · 2 |
| 9 | `close:econ:trade` | 1.1 | 74.2 | 74.2 | 74.2 | 0.08 | `computeShadowPrices sim/economy-sim-v2.js:995` — `function computeShadowPrices(v) {` | 1120 · 1602 (4) | 85 · 86 | d24-han-on-1 · 1 |
| 10 | `bandits.onGameTick` | 1.7 | 40.6 | 41 | 41 | 0.07 | `(anon) server/zone.js:20112` — `setInterval(() => {` | 53 · 53 (1) | — · — | d24-nip-on-1 · 0 |
| 11 | `untracked:deprecate node:internal/util:175` | 1.1 | 52.5 | 52.5 | 52.5 | 0.06 | `deprecate node:internal/util:175` | — · — (0) | — · — | d24-han-on-1 · — |
| 12 | `wildlife.tick` | 1.1 | 35.4 | 35.4 | 35.4 | 0.04 | `(anon) server/zone.js:20112` — `setInterval(() => {` | — · — (0) | 54 · 54 | d24-nip-on-1 · 0 |
| 13 | `ws:village_view` | 0.6 | 72.5 | 72.5 | 72.5 | 0.04 | `board server/trade.js:128` — `function board(ledger, econV2, vil, vid, inventory, numeraire, takeKca` | 80 · 80 (1) | 95 · 95 | d24-han-on-1 · 0 |
| 14 | `close:econ:caravan` | 0.6 | 54.9 | 54.9 | 54.9 | 0.03 | `_targetV2 sim/economy-sim-v2.js:879` — `function _targetV2(v, r, ctx) {` | 2259 · 2259 (2) | 67 · 67 | d24-han-on-2 · 2 |
| 15 | `close:econ:head` | 0.6 | 43.6 | 43.6 | 43.6 | 0.03 | `_targetV2 sim/economy-sim-v2.js:879` — `function _targetV2(v, r, ctx) {` | — · — (0) | 74 · 75 | d24-han-on-1 · 1 |
| 16 | `untracked:(garbage collector) :0` | 0.6 | 52.6 | 52.6 | 52.6 | 0.03 | `(garbage collector) :0` | — · — (0) | 85 · 85 | d24-han-on-2 · — |
| 17 | `ws:village_donate` | 0.6 | 44.4 | 44.4 | 44.4 | 0.03 | `updateVillageState server/zone-local-db.js:838` — `function updateVillageState(id, econState, population, day) { stmtUpda` | 50 · 50 (2) | — · — | d24-han-on-2 · 2 |
| 18 | `ws:village_trade` | 0.6 | 53.8 | 53.8 | 53.8 | 0.03 | `isCrop server/crops.js:95` — `function isCrop(item) { return Object.prototype.hasOwnProperty.call(CR` | 68 · 68 (1) | 84 · 84 | d24-han-on-1 · 1 |
| | … 그 밖 1조각 | | | | | 0.02 | | | | |

## 하루 24분 — `d24-han-off` (판 d24-han-off-1 · d24-han-off-2 · 1.16시간 · 33 ms 넘는 일 80번/시간 · 막은 초 6.56초/시간)

| # | 조각 | 번/시간 | 가운데 ms | p99 | 가장 김 | 초/시간 | 무엇을 불렀나(가장 큰 몫) | 요청 늦음 가운데 · 가장 김 ms(n) | 화면 멎음 가운데 · 가장 김 ms | 가장 긴 판 · 날 |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `tick:body` | 18.9 | 45.9 | 369.1 | 369.1 | 1.71 | `activateChunk server/zone.js:959` — `function activateChunk(cx, cy) {` | 107 · 1996 (10) | 93 · 392 | d24-han-off-2 · 1 |
| 2 | `close:life:쉼표` | 17.2 | 39.7 | 83.2 | 83.2 | 0.8 | `isBlockedByWall server/zone.js:19831` — `function isBlockedByWall(newX, newY, oldX, oldY, playerFloor = 0, trac` | 182 · 300 (20) | 64 · 92 | d24-han-off-1 · 1 |
| 3 | `untracked:(anon) server/zone.js:21852` (`process.on('SIGTERM', () => gracefulShutdown('SIGT`) | 0.9 | 923.9 | 923.9 | 923.9 | 0.79 | `fin server/villages.js:23957` — `const fin = (why) => {` | — · — (0) | — · — | d24-han-off-2 · — |
| 4 | `untracked:_acceptConnection server/zone.js:8388` (`async function _acceptConnection(ws, req, C) {`) | 6.9 | 62 | 315 | 315 | 0.79 | `wireOf server/streams.js:273` — `function wireOf(zoneId) {` | — · — (0) | 78 · 106 | d24-han-off-1 · — |
| 5 | `close:caravan_sync:cold` | 12 | 45.4 | 108.5 | 108.5 | 0.67 | `generateChunkResources server/chunk.js:659` — `function generateChunkResources(zoneId, biome, cx, cy, chunkSize, harv` | 1753 · 1996 (63) | 76 · 109 | d24-han-off-2 · 2 |
| 6 | `close:caravan_sync:resume` | 6 | 90.1 | 130.4 | 130.4 | 0.53 | `_walkResume server/villages.js:5640` — `function _walkResume(key, coarse, budgetMs) {` | 1753 · 1996 (31) | 104 · 146 | d24-han-off-2 · 2 |
| 7 | `close:events` | 3.4 | 87 | 211.9 | 211.9 | 0.36 | `ensureShelter server/villages.js:18524` — `function ensureShelter(vid, arrive) {` | 903 · 1996 (19) | 103 · 212 | d24-han-off-1 · 1 |
| 8 | `close:econ:trade` | 2.6 | 93.5 | 201.7 | 201.7 | 0.33 | `tickTradeV2Steps sim/economy-sim-v2.js:1989` — `function* tickTradeV2Steps(world, day) {` | 225 · 225 (2) | 125 · 209 | d24-han-off-1 · 1 |
| 9 | `villages:조각 밖` | 4.3 | 39.7 | 86 | 86 | 0.21 | `serializeEcon server/villages.js:1946` — `function serializeEcon(v) {` | 903 · 1945 (11) | 58 · 59 | d24-han-off-2 · 2 |
| 10 | `close:econ:head` | 1.7 | 61.8 | 61.8 | 61.8 | 0.1 | `computeShadowPrices sim/economy-sim-v2.js:995` — `function computeShadowPrices(v) {` | 47 · 47 (1) | 89 · 90 | d24-han-off-2 · 3 |
| 11 | `untracked:deprecate node:internal/util:175` | 1.7 | 51.1 | 51.1 | 51.1 | 0.08 | `deprecate node:internal/util:175` | — · — (0) | — · — | d24-han-off-1 · — |
| 12 | `wildlife.tick` | 1.7 | 61.8 | 61.8 | 61.8 | 0.08 | `_searchStep sim/path-core.js:351` — `function _searchStep(S, budget) {` | 45 · 45 (1) | 71 · 71 | d24-han-off-1 · 0 |
| 13 | `untracked:(garbage collector) :0` | 0.9 | 53.2 | 53.2 | 53.2 | 0.05 | `(garbage collector) :0` | 75 · 75 (2) | 63 · 63 | d24-han-off-2 · — |
| 14 | `close:econ:caravan` | 0.9 | 43.9 | 43.9 | 43.9 | 0.04 | `_caravanArrive sim/economy-sim-v2.js:2504` — `function _caravanArrive(world, c, day) {` | — · — (0) | 53 · 53 | d24-han-off-2 · 3 |
| 15 | `bandits.onGameTick` | 0.9 | 34.3 | 34.3 | 34.3 | 0.03 | `(anon) server/zone.js:20112` — `setInterval(() => {` | 71 · 71 (1) | 51 · 51 | d24-han-off-1 · 0 |

## 하루 24분 — `d24-han-on` (판 d24-han-on-1 · d24-han-on-2 · 1.16시간 · 33 ms 넘는 일 80번/시간 · 막은 초 7.1초/시간)

| # | 조각 | 번/시간 | 가운데 ms | p99 | 가장 김 | 초/시간 | 무엇을 불렀나(가장 큰 몫) | 요청 늦음 가운데 · 가장 김 ms(n) | 화면 멎음 가운데 · 가장 김 ms | 가장 긴 판 · 날 |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `untracked:(anon) server/zone.js:21852` (`process.on('SIGTERM', () => gracefulShutdown('SIGT`) | 1.7 | 1007.9 | 1007.9 | 1007.9 | 1.62 | `fin server/villages.js:23957` — `const fin = (why) => {` | — · — (0) | — · — | d24-han-on-1 · — |
| 2 | `tick:body` | 19.8 | 45.2 | 342.5 | 342.5 | 1.56 | `activateChunk server/zone.js:959` — `function activateChunk(cx, cy) {` | 39 · 97 (6) | 73 · 359 | d24-han-on-1 · 0 |
| 3 | `close:life:쉼표` | 20.6 | 42.4 | 110.2 | 110.2 | 1.05 | `isBlockedByWall server/zone.js:19831` — `function isBlockedByWall(newX, newY, oldX, oldY, playerFloor = 0, trac` | 184 · 267 (34) | 69 · 115 | d24-han-on-1 · 1 |
| 4 | `untracked:_acceptConnection server/zone.js:8388` (`async function _acceptConnection(ws, req, C) {`) | 6 | 45.1 | 304.5 | 304.5 | 0.7 | `wireOf server/streams.js:273` — `function wireOf(zoneId) {` | — · — (0) | 74 · 91 | d24-han-on-1 · — |
| 5 | `close:caravan_sync:cold` | 10.3 | 50.7 | 139.5 | 139.5 | 0.69 | `generateChunkResources server/chunk.js:659` — `function generateChunkResources(zoneId, biome, cx, cy, chunkSize, harv` | 1920 · 2259 (56) | 73 · 149 | d24-han-on-2 · 2 |
| 6 | `close:caravan_sync:resume` | 6 | 72.7 | 156.3 | 156.3 | 0.52 | `_walkResume server/villages.js:5640` — `function _walkResume(key, coarse, budgetMs) {` | 1920 · 2259 (31) | 111 · 170 | d24-han-on-2 · 2 |
| 7 | `close:events` | 2.6 | 50.4 | 237.6 | 237.6 | 0.28 | `pickShelterSpot server/villages.js:18495` — `function pickShelterSpot(vid, arrive) {` | 787 · 2259 (15) | 238 · 238 | d24-han-on-1 · 1 |
| 8 | `villages:조각 밖` | 3.4 | 47 | 98.5 | 98.5 | 0.19 | `serializeEcon server/villages.js:1946` — `function serializeEcon(v) {` | 1602 · 2259 (10) | 79 · 80 | d24-han-on-2 · 2 |
| 9 | `untracked:deprecate node:internal/util:175` | 1.7 | 52.5 | 52.5 | 52.5 | 0.08 | `deprecate node:internal/util:175` | — · — (0) | — · — | d24-han-on-1 · — |
| 10 | `close:econ:trade` | 0.9 | 74.2 | 74.2 | 74.2 | 0.06 | `computeShadowPrices sim/economy-sim-v2.js:995` — `function computeShadowPrices(v) {` | 1602 · 1602 (2) | 85 · 86 | d24-han-on-1 · 1 |
| 11 | `ws:village_view` | 0.9 | 72.5 | 72.5 | 72.5 | 0.06 | `board server/trade.js:128` — `function board(ledger, econV2, vil, vid, inventory, numeraire, takeKca` | 80 · 80 (1) | 95 · 95 | d24-han-on-1 · 0 |
| 12 | `close:econ:caravan` | 0.9 | 54.9 | 54.9 | 54.9 | 0.05 | `_targetV2 sim/economy-sim-v2.js:879` — `function _targetV2(v, r, ctx) {` | 2259 · 2259 (2) | 67 · 67 | d24-han-on-2 · 2 |
| 13 | `untracked:(garbage collector) :0` | 0.9 | 52.6 | 52.6 | 52.6 | 0.05 | `(garbage collector) :0` | — · — (0) | 85 · 85 | d24-han-on-2 · — |
| 14 | `ws:village_trade` | 0.9 | 53.8 | 53.8 | 53.8 | 0.05 | `isCrop server/crops.js:95` — `function isCrop(item) { return Object.prototype.hasOwnProperty.call(CR` | 68 · 68 (1) | 84 · 84 | d24-han-on-1 · 1 |
| 15 | `close:econ:head` | 0.9 | 43.6 | 43.6 | 43.6 | 0.04 | `_targetV2 sim/economy-sim-v2.js:879` — `function _targetV2(v, r, ctx) {` | — · — (0) | 74 · 75 | d24-han-on-1 · 1 |
| 16 | `ws:chat` | 0.9 | 42.4 | 42.4 | 42.4 | 0.04 | `rawSend server/zone.js:21659` — `function rawSend(ws, str) {` | 8 · 8 (1) | — · — | d24-han-on-2 · 2 |
| 17 | `ws:village_donate` | 0.9 | 44.4 | 44.4 | 44.4 | 0.04 | `updateVillageState server/zone-local-db.js:838` — `function updateVillageState(id, econState, population, day) { stmtUpda` | 50 · 50 (2) | — · — | d24-han-on-2 · 2 |
| 18 | `wildlife.tick` | 0.9 | 34 | 34 | 34 | 0.03 | `(anon) server/zone.js:20112` — `setInterval(() => {` | — · — (0) | — · — | d24-han-on-1 · 0 |

## 하루 24분 — `d24-nip-off` (판 d24-nip-off-1 · 0.58시간 · 33 ms 넘는 일 79.3번/시간 · 막은 초 4.59초/시간)

| # | 조각 | 번/시간 | 가운데 ms | p99 | 가장 김 | 초/시간 | 무엇을 불렀나(가장 큰 몫) | 요청 늦음 가운데 · 가장 김 ms(n) | 화면 멎음 가운데 · 가장 김 ms | 가장 긴 판 · 날 |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `tick:body` | 43.1 | 37.5 | 235 | 235 | 2.04 | `activateChunk server/zone.js:959` — `function activateChunk(cx, cy) {` | 53 · 74 (6) | 63 · 258 | d24-nip-off-1 · 0 |
| 2 | `close:events` | 5.2 | 72.7 | 179.1 | 179.1 | 0.55 | `ensureShelter server/villages.js:18524` — `function ensureShelter(vid, arrive) {` | 661 · 723 (9) | 181 · 181 | d24-nip-off-1 · 1 |
| 3 | `close:caravan_sync:resume` | 5.2 | 99.3 | 155.4 | 155.4 | 0.53 | `_walkResume server/villages.js:5640` — `function _walkResume(key, coarse, budgetMs) {` | 723 · 723 (5) | 114 · 171 | d24-nip-off-1 · 2 |
| 4 | `untracked:_acceptConnection server/zone.js:8388` (`async function _acceptConnection(ws, req, C) {`) | 1.7 | 241.7 | 241.7 | 241.7 | 0.42 | `wireOf server/streams.js:273` — `function wireOf(zoneId) {` | — · — (0) | — · — | d24-nip-off-1 · — |
| 5 | `close:caravan_sync:cold` | 6.9 | 45.3 | 50.6 | 50.6 | 0.3 | `_walkResume server/villages.js:5640` — `function _walkResume(key, coarse, budgetMs) {` | 723 · 723 (8) | 53 · 53 | d24-nip-off-1 · 2 |
| 6 | `close:econ:trade` | 3.4 | 85.3 | 85.3 | 85.3 | 0.23 | `tickTradeV2Steps sim/economy-sim-v2.js:1989` — `function* tickTradeV2Steps(world, day) {` | 661 · 713 (3) | 91 · 91 | d24-nip-off-1 · 1 |
| 7 | `villages:조각 밖` | 5.2 | 46.7 | 50.5 | 50.5 | 0.23 | `serializeEcon server/villages.js:1946` — `function serializeEcon(v) {` | 617 · 723 (8) | 65 · 68 | d24-nip-off-1 · 2 |
| 8 | `close:life:쉼표` | 5.2 | 34.4 | 34.6 | 34.6 | 0.18 | `_huntBandBuild server/villages.js:20510` — `function _huntBandBuild(vil) {` | 97 · 97 (2) | 62 · 62 | d24-nip-off-1 · 1 |
| 9 | `bandits.onGameTick` | 3.4 | 38.5 | 38.5 | 38.5 | 0.13 | `pathStep sim/path-core.js:474` — `function pathStep(S, budgetNodes) { return _searchStep(S, budgetNodes ` | 63 · 63 (1) | 67 · 67 | d24-nip-off-1 · 1 |

## 하루 24분 — `d24-nip-on` (판 d24-nip-on-1 · 0.58시간 · 33 ms 넘는 일 81번/시간 · 막은 초 4.73초/시간)

| # | 조각 | 번/시간 | 가운데 ms | p99 | 가장 김 | 초/시간 | 무엇을 불렀나(가장 큰 몫) | 요청 늦음 가운데 · 가장 김 ms(n) | 화면 멎음 가운데 · 가장 김 ms | 가장 긴 판 · 날 |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `tick:body` | 48.3 | 39.1 | 192.6 | 192.6 | 2.37 | `(anon) server/zone.js:20112` — `setInterval(() => {` | 42 · 53 (6) | 64 · 214 | d24-nip-on-1 · 0 |
| 2 | `close:caravan_sync:resume` | 5.2 | 68.6 | 169.6 | 169.6 | 0.49 | `_walkResume server/villages.js:5640` — `function _walkResume(key, coarse, budgetMs) {` | 924 · 947 (10) | 79 · 184 | d24-nip-on-1 · 2 |
| 3 | `close:events` | 5.2 | 48 | 197.7 | 197.7 | 0.48 | `ensureShelter server/villages.js:18524` — `function ensureShelter(vid, arrive) {` | 873 · 1120 (14) | 199 · 200 | d24-nip-on-1 · 1 |
| 4 | `untracked:_acceptConnection server/zone.js:8388` (`async function _acceptConnection(ws, req, C) {`) | 1.7 | 255.9 | 255.9 | 255.9 | 0.44 | `wireOf server/streams.js:273` — `function wireOf(zoneId) {` | — · — (0) | — · — | d24-nip-on-1 · — |
| 5 | `villages:조각 밖` | 5.2 | 41.3 | 81 | 81 | 0.28 | `(anon) server/zone.js:20112` — `setInterval(() => {` | 873 · 1120 (9) | 70 · 70 | d24-nip-on-1 · 2 |
| 6 | `close:caravan_sync:cold` | 5.2 | 49.5 | 52.4 | 52.4 | 0.24 | `_t661ReturnPts server/villages.js:6265` — `function _t661ReturnPts(body) {` | 924 · 947 (9) | 56 · 56 | d24-nip-on-1 · 2 |
| 7 | `bandits.onGameTick` | 5.2 | 40.6 | 41 | 41 | 0.2 | `(anon) server/zone.js:20112` — `setInterval(() => {` | 53 · 53 (1) | — · — | d24-nip-on-1 · 0 |
| 8 | `close:econ:trade` | 1.7 | 57.4 | 57.4 | 57.4 | 0.1 | `computeShadowPrices sim/economy-sim-v2.js:995` — `function computeShadowPrices(v) {` | 1120 · 1120 (2) | 73 · 73 | d24-nip-on-1 · 1 |
| 9 | `close:life:쉼표` | 1.7 | 34.7 | 34.7 | 34.7 | 0.06 | `_huntBandBuild server/villages.js:20510` — `function _huntBandBuild(vil) {` | 52 · 52 (1) | — · — | d24-nip-on-1 · 1 |
| 10 | `wildlife.tick` | 1.7 | 35.4 | 35.4 | 35.4 | 0.06 | `(anon) server/zone.js:20112` — `setInterval(() => {` | — · — (0) | 54 · 54 | d24-nip-on-1 · 0 |

## §1b 순위표 — 하루 60초(날 일이 24배 잦다 — 날 경계 일의 초/시간은 라이브의 24배 꼴)

## 하루 60초 — `d60-all-off` (판 d60-han-off-1 · d60-han-off-2 · d60-nip-off-1 · 1.22시간 · 33 ms 넘는 일 803.6번/시간 · 막은 초 196.64초/시간)

| # | 조각 | 번/시간 | 가운데 ms | p99 | 가장 김 | 초/시간 | 무엇을 불렀나(가장 큰 몫) | 요청 늦음 가운데 · 가장 김 ms(n) | 화면 멎음 가운데 · 가장 김 ms | 가장 긴 판 · 날 |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `close:bandit` | 0.8 | 168558.9 | 168558.9 | 168558.9 | 137.94 | `_searchStep sim/path-core.js:351` — `function _searchStep(S, budget) {` | 90000 · 90000 (10) | 168560 · 168560 | d60-han-off-2 · 1594 |
| 2 | `close:caravan_sync:resume` | 302.8 | 70 | 416.3 | 490.6 | 25.03 | `_searchStep sim/path-core.js:351` — `function _searchStep(S, budget) {` | 2410 · 3106 (1014) | 86 · 506 | d60-han-off-1 · 4 |
| 3 | `villages:조각 밖` | 82.7 | 42.2 | 1303.3 | 1809.8 | 6.42 | `board server/trade.js:128` — `function board(ledger, econV2, vil, vid, inventory, numeraire, takeKca` | 1633 · 3106 (152) | 62 · 1826 | d60-nip-off-1 · 1 |
| 4 | `tick:body` | 69.6 | 38.6 | 538.9 | 538.9 | 4.03 | `(anon) server/zone.js:20112` — `setInterval(() => {` | 2604 · 90000 (44) | 67 · 455 | d60-han-off-2 · 1593 |
| 5 | `close:caravan_sync:cold` | 72 | 43.8 | 414 | 414 | 3.97 | `_t661ReturnPts server/villages.js:6265` — `function _t661ReturnPts(body) {` | 1897 · 3095 (300) | 62 · 419 | d60-han-off-1 · 8 |
| 6 | `close:events` | 51.6 | 56.3 | 135.1 | 135.1 | 3.08 | `computeShadowPrices sim/economy-sim-v2.js:995` — `function computeShadowPrices(v) {` | 1957 · 3106 (231) | 70 · 136 | d60-nip-off-1 · 1 |
| 7 | `untracked:(anon) server/zone.js:21852` (`process.on('SIGTERM', () => gracefulShutdown('SIGT`) | 1.6 | 1884.8 | 1884.8 | 1884.8 | 2.93 | `fin server/villages.js:23957` — `const fin = (why) => {` | — · — (0) | — · — | d60-nip-off-1 · — |
| 8 | `close:econ:trade` | 43.4 | 43.6 | 114.3 | 114.3 | 2.14 | `tickTradeV2Steps sim/economy-sim-v2.js:1989` — `function* tickTradeV2Steps(world, day) {` | 1355 · 90000 (41) | 68 · 114 | d60-han-off-2 · 1594 |
| 9 | `close:wx` | 22.9 | 88.6 | 152.3 | 152.3 | 1.99 | `territoryBoundary server/villages.js:3610` — `function territoryBoundary(territory, ccx, ccy) {` | 2575 · 90000 (51) | 103 · 167 | d60-nip-off-1 · 26 |
| 10 | `close:life:쉼표` | 43.4 | 39.2 | 119.5 | 119.5 | 1.89 | `isBlockedByWall server/zone.js:19831` — `function isBlockedByWall(newX, newY, oldX, oldY, playerFloor = 0, trac` | 96 · 90000 (41) | 65 · 121 | d60-nip-off-1 · 1 |
| 11 | `close:terr` | 37.6 | 37.9 | 66.7 | 66.7 | 1.51 | `generateChunkResources server/chunk.js:659` — `function generateChunkResources(zoneId, biome, cx, cy, chunkSize, harv` | 2684 · 90000 (54) | 53 · 55 | d60-han-off-2 · 1594 |
| 12 | `close:roads` | 0.8 | 1704.9 | 1704.9 | 1704.9 | 1.4 | `villageOfCell server/villages.js:18539` — `function villageOfCell(cx, cy) {` | 90000 · 90000 (5) | 168560 · 168560 | d60-han-off-2 · 1594 |
| 13 | `close:caravan_sync` | 18.8 | 42.4 | 152.1 | 152.1 | 1.05 | `stampCell server/roads.js:116` — `function stampCell(cx, cy) { // +1 답압(랩 roadStamp verbatim) — 등급 반환` | 2410 · 90000 (82) | 63 · 152 | d60-nip-off-1 · 28 |
| 14 | `untracked:_acceptConnection server/zone.js:8388` (`async function _acceptConnection(ws, req, C) {`) | 9 | 54.7 | 342.3 | 342.3 | 1.05 | `wireOf server/streams.js:273` — `function wireOf(zoneId) {` | — · — (0) | 75 · 95 | d60-han-off-2 · — |
| 15 | `close:econ:caravan` | 21.3 | 46.2 | 72.6 | 72.6 | 1 | `computeShadowPrices sim/economy-sim-v2.js:995` — `function computeShadowPrices(v) {` | 1632 · 90000 (24) | 60 · 77 | d60-han-off-1 · 22 |
| 16 | `close:econ:head` | 7.4 | 43.5 | 65.1 | 65.1 | 0.34 | `computeShadowPrices sim/economy-sim-v2.js:995` — `function computeShadowPrices(v) {` | 57 · 1808 (4) | 71 · 1705 | d60-nip-off-1 · 1 |
| 17 | `close:ore` | 5.7 | 47.2 | 92.1 | 92.1 | 0.32 | `_oreScanRow server/villages.js:7512` — `function _oreScanRow(vil) {` | 189 · 189 (3) | 90 · 100 | d60-nip-off-1 · 1 |
| 18 | `bandits.onGameTick` | 3.3 | 47.7 | 53.1 | 53.1 | 0.14 | `(anon) server/zone.js:20112` — `setInterval(() => {` | 123 · 123 (2) | 63 · 80 | d60-nip-off-1 · 1 |
| | … 그 밖 7조각 | | | | | 0.43 | | | | |

## 하루 60초 — `d60-all-on` (판 d60-han-on-1 · d60-han-on-2 · d60-nip-on-1 · 1.22시간 · 33 ms 넘는 일 839.9번/시간 · 막은 초 197.06초/시간)

| # | 조각 | 번/시간 | 가운데 ms | p99 | 가장 김 | 초/시간 | 무엇을 불렀나(가장 큰 몫) | 요청 늦음 가운데 · 가장 김 ms(n) | 화면 멎음 가운데 · 가장 김 ms | 가장 긴 판 · 날 |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `close:bandit` | 0.8 | 167646.5 | 167646.5 | 167646.5 | 137.77 | `_searchStep sim/path-core.js:351` — `function _searchStep(S, budget) {` | 90000 · 90000 (10) | 167648 · 167648 | d60-han-on-2 · 1598 |
| 2 | `close:caravan_sync:resume` | 346.8 | 69 | 255.1 | 4384.4 | 31.47 | `_searchStep sim/path-core.js:351` — `function _searchStep(S, budget) {` | 2530 · 90000 (867) | 85 · 525 | d60-han-on-2 · 1598 |
| 3 | `villages:조각 밖` | 101.9 | 44.1 | 180.7 | 240.7 | 5.26 | `_t728Meta server/villages.js:23798` — `function _t728Meta() {` | 1518 · 90000 (154) | 65 · 201 | d60-nip-on-1 · 2 |
| 4 | `close:caravan_sync:cold` | 88.8 | 42.7 | 119.4 | 122.9 | 4.24 | `_searchStep sim/path-core.js:351` — `function _searchStep(S, budget) {` | 2239 · 3026 (208) | 65 · 186 | d60-han-on-1 · 13 |
| 5 | `tick:body` | 73.1 | 38.1 | 426.2 | 426.2 | 3.99 | `(anon) server/zone.js:20112` — `setInterval(() => {` | 102 · 2958 (44) | 63 · 347 | d60-han-on-2 · 1597 |
| 6 | `close:life:쉼표` | 66.6 | 40.9 | 208.2 | 208.2 | 3.58 | `_lifeDailySteps server/villages.js:21801` — `function* _lifeDailySteps(vil) {   // 게임일 경계: 크루·클레임 재대사(디스폰 누수 자가치유) ` | 57 · 90000 (53) | 66 · 225 | d60-han-on-1 · 1 |
| 7 | `close:roads` | 9 | 85.1 | 2002.3 | 2002.3 | 2.48 | `villageOfCell server/villages.js:18539` — `function villageOfCell(cx, cy) {` | 90000 · 90000 (16) | 97 · 167648 | d60-han-on-2 · 1598 |
| 8 | `close:events` | 34.5 | 41.9 | 152.1 | 152.1 | 1.64 | `computeShadowPrices sim/economy-sim-v2.js:995` — `function computeShadowPrices(v) {` | 2423 · 90000 (143) | 58 · 164 | d60-han-on-1 · 1 |
| 9 | `close:caravan_sync` | 20.5 | 68 | 156.6 | 156.6 | 1.54 | `_t566OnPaved server/zone.js:524` — `function _t566OnPaved(cx, cy) {` | 2423 · 2995 (72) | 87 · 160 | d60-han-on-1 · 24 |
| 10 | `close:terr` | 31.2 | 37.3 | 71.7 | 71.7 | 1.29 | `generateChunkResources server/chunk.js:659` — `function generateChunkResources(zoneId, biome, cx, cy, chunkSize, harv` | 2995 · 90000 (54) | 59 · 82 | d60-han-on-2 · 1599 |
| 11 | `close:econ:caravan` | 23 | 50 | 105.6 | 105.6 | 1.18 | `_targetV2 sim/economy-sim-v2.js:879` — `function _targetV2(v, r, ctx) {` | 2241 · 2853 (12) | 70 · 119 | d60-nip-on-1 · 20 |
| 12 | `untracked:_acceptConnection server/zone.js:8388` (`async function _acceptConnection(ws, req, C) {`) | 10.7 | 49.5 | 331.1 | 331.1 | 1.08 | `wireOf server/streams.js:273` — `function wireOf(zoneId) {` | — · — (0) | 81 · 93 | d60-han-on-2 · — |
| 13 | `close:econ:head` | 13.1 | 39.1 | 67.1 | 67.1 | 0.54 | `computeShadowPrices sim/economy-sim-v2.js:995` — `function computeShadowPrices(v) {` | 69 · 90000 (11) | 63 · 2005 | d60-han-on-2 · 1598 |
| 14 | `close:ore` | 5.8 | 35.6 | 84.9 | 84.9 | 0.27 | `_oreScanRow server/villages.js:7512` — `function _oreScanRow(vil) {` | — · — (0) | 93 · 94 | d60-nip-on-1 · 1 |
| 15 | `bandits.onGameTick` | 4.1 | 33.8 | 36.6 | 36.6 | 0.14 | `(anon) server/zone.js:20112` — `setInterval(() => {` | 82 · 82 (1) | 56 · 56 | d60-nip-on-1 · 1 |
| 16 | `untracked:(garbage collector) :0` | 2.5 | 47.1 | 86.3 | 86.3 | 0.14 | `(garbage collector) :0` | 208 · 208 (2) | 122 · 132 | d60-han-on-1 · — |
| 17 | `untracked:deprecate node:internal/util:175` | 1.6 | 79.8 | 79.8 | 79.8 | 0.11 | `deprecate node:internal/util:175` | — · — (0) | — · — | d60-nip-on-1 · — |
| 18 | `wildlife.tick` | 0.8 | 117.6 | 117.6 | 117.6 | 0.1 | `pathStep sim/path-core.js:474` — `function pathStep(S, budgetNodes) { return _searchStep(S, budgetNodes ` | — · — (0) | 133 · 133 | d60-han-on-1 · 12 |
| | … 그 밖 5조각 | | | | | 0.24 | | | | |

## 하루 60초 — `d60-han-off` (판 d60-han-off-1 · d60-han-off-2 · 0.64시간 · 33 ms 넘는 일 779.3번/시간 · 막은 초 320.48초/시간)

| # | 조각 | 번/시간 | 가운데 ms | p99 | 가장 김 | 초/시간 | 무엇을 불렀나(가장 큰 몫) | 요청 늦음 가운데 · 가장 김 ms(n) | 화면 멎음 가운데 · 가장 김 ms | 가장 긴 판 · 날 |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `close:bandit` | 1.6 | 168558.9 | 168558.9 | 168558.9 | 262.19 | `_searchStep sim/path-core.js:351` — `function _searchStep(S, budget) {` | 90000 · 90000 (10) | 168560 · 168560 | d60-han-off-2 · 1594 |
| 2 | `close:caravan_sync:resume` | 267.5 | 64.5 | 476.2 | 490.6 | 22.59 | `_searchStep sim/path-core.js:351` — `function _searchStep(S, budget) {` | 2292 · 3095 (528) | 79 · 506 | d60-han-off-1 · 4 |
| 3 | `close:caravan_sync:cold` | 110.4 | 44.5 | 414 | 414 | 6.42 | `_t661ReturnPts server/villages.js:6265` — `function _t661ReturnPts(body) {` | 1930 · 3095 (252) | 66 · 419 | d60-han-off-1 · 8 |
| 4 | `villages:조각 밖` | 68.4 | 42 | 1303.3 | 1303.3 | 5.26 | `board server/trade.js:128` — `function board(ledger, econV2, vil, vid, inventory, numeraire, takeKca` | 1633 · 3095 (62) | 64 · 1319 | d60-han-off-1 · 1 |
| 5 | `tick:body` | 37.3 | 49.7 | 538.9 | 538.9 | 3.39 | `(anon) server/zone.js:20112` — `setInterval(() => {` | 90000 · 90000 (17) | 73 · 455 | d60-han-off-2 · 1593 |
| 6 | `close:events` | 49.8 | 54.6 | 123.8 | 123.8 | 2.82 | `computeShadowPrices sim/economy-sim-v2.js:995` — `function computeShadowPrices(v) {` | 1899 · 3095 (124) | 68 · 125 | d60-han-off-1 · 1 |
| 7 | `close:roads` | 1.6 | 1704.9 | 1704.9 | 1704.9 | 2.65 | `villageOfCell server/villages.js:18539` — `function villageOfCell(cx, cy) {` | 90000 · 90000 (5) | 168560 · 168560 | d60-han-off-2 · 1594 |
| 8 | `untracked:(anon) server/zone.js:21852` (`process.on('SIGTERM', () => gracefulShutdown('SIGT`) | 1.6 | 1693.5 | 1693.5 | 1693.5 | 2.63 | `fin server/villages.js:23957` — `const fin = (why) => {` | — · — (0) | — · — | d60-han-off-1 · — |
| 9 | `close:life:쉼표` | 56 | 39.6 | 104.3 | 104.3 | 2.44 | `isBlockedByWall server/zone.js:19831` — `function isBlockedByWall(newX, newY, oldX, oldY, playerFloor = 0, trac` | 144 · 90000 (34) | 65 · 106 | d60-han-off-1 · 27 |
| 10 | `close:wx` | 24.9 | 86.1 | 139.6 | 139.6 | 2.07 | `territoryBoundary server/villages.js:3610` — `function territoryBoundary(territory, ccx, ccy) {` | 2575 · 90000 (33) | 91 · 152 | d60-han-off-1 · 24 |
| 11 | `close:terr` | 48.2 | 37.4 | 66.7 | 66.7 | 1.94 | `generateChunkResources server/chunk.js:659` — `function generateChunkResources(zoneId, biome, cx, cy, chunkSize, harv` | 2773 · 90000 (43) | 52 · 55 | d60-han-off-2 · 1594 |
| 12 | `close:econ:trade` | 38.9 | 41.8 | 114.3 | 114.3 | 1.92 | `tickTradeV2Steps sim/economy-sim-v2.js:1989` — `function* tickTradeV2Steps(world, day) {` | 1632 · 90000 (27) | 68 · 114 | d60-han-off-2 · 1594 |
| 13 | `untracked:_acceptConnection server/zone.js:8388` (`async function _acceptConnection(ws, req, C) {`) | 14 | 54.7 | 342.3 | 342.3 | 1.44 | `wireOf server/streams.js:273` — `function wireOf(zoneId) {` | — · — (0) | 77 · 95 | d60-han-off-2 · — |
| 14 | `close:econ:caravan` | 28 | 46.3 | 72.6 | 72.6 | 1.36 | `computeShadowPrices sim/economy-sim-v2.js:995` — `function computeShadowPrices(v) {` | 1792 · 90000 (20) | 67 · 77 | d60-han-off-1 · 22 |
| 15 | `close:caravan_sync` | 15.6 | 40.9 | 61.2 | 61.2 | 0.66 | `_caravanSyncSweep server/villages.js:6938` — `function _caravanSyncSweep(S) {` | 2209 · 90000 (40) | 52 · 89 | d60-han-off-2 · 1594 |
| 16 | `ws:village_donate` | 3.1 | 72.2 | 72.2 | 72.2 | 0.19 | `updateVillageState server/zone-local-db.js:838` — `function updateVillageState(id, econState, population, day) { stmtUpda` | 69 · 69 (2) | 109 · 111 | d60-han-off-2 · 1593 |
| 17 | `bandits.onGameTick` | 3.1 | 47.7 | 47.7 | 47.7 | 0.13 | `(anon) server/zone.js:20112` — `setInterval(() => {` | — · — (0) | 80 · 80 | d60-han-off-1 · 1 |
| 18 | `close:econ:head` | 3.1 | 43.5 | 43.5 | 43.5 | 0.13 | `head sim/economy-sim-v2.js:3189` — `head() {` | 57 · 57 (1) | 71 · 1705 | d60-han-off-2 · 1594 |
| | … 그 밖 4조각 | | | | | 0.26 | | | | |

## 하루 60초 — `d60-han-on` (판 d60-han-on-1 · d60-han-on-2 · 0.64시간 · 33 ms 넘는 일 791.9번/시간 · 막은 초 323.49초/시간)

| # | 조각 | 번/시간 | 가운데 ms | p99 | 가장 김 | 초/시간 | 무엇을 불렀나(가장 큰 몫) | 요청 늦음 가운데 · 가장 김 ms(n) | 화면 멎음 가운데 · 가장 김 ms | 가장 긴 판 · 날 |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `close:bandit` | 1.6 | 167646.5 | 167646.5 | 167646.5 | 261.85 | `_searchStep sim/path-core.js:351` — `function _searchStep(S, budget) {` | 90000 · 90000 (10) | 167648 · 167648 | d60-han-on-2 · 1598 |
| 2 | `close:caravan_sync:resume` | 306.1 | 67.2 | 508.4 | 4384.4 | 32.22 | `_walkResume server/villages.js:5640` — `function _walkResume(key, coarse, budgetMs) {` | 2480 · 90000 (439) | 81 · 525 | d60-han-on-2 · 1598 |
| 3 | `close:caravan_sync:cold` | 139 | 42.7 | 122.9 | 122.9 | 6.69 | `_searchStep sim/path-core.js:351` — `function _searchStep(S, budget) {` | 2200 · 2995 (174) | 64 · 186 | d60-han-on-1 · 13 |
| 4 | `close:life:쉼표` | 85.9 | 40.4 | 208.2 | 208.2 | 4.31 | `isBlockedByWall server/zone.js:19831` — `function isBlockedByWall(newX, newY, oldX, oldY, playerFloor = 0, trac` | 57 · 90000 (40) | 62 · 225 | d60-han-on-1 · 1 |
| 5 | `close:roads` | 9.4 | 92.9 | 2002.3 | 2002.3 | 4.07 | `villageOfCell server/villages.js:18539` — `function villageOfCell(cx, cy) {` | 90000 · 90000 (12) | 103 · 167648 | d60-han-on-2 · 1598 |
| 6 | `villages:조각 밖` | 76.5 | 42.5 | 108.5 | 108.5 | 3.59 | `_t728Meta server/villages.js:23798` — `function _t728Meta() {` | 1029 · 90000 (62) | 64 · 88 | d60-han-on-1 · 2 |
| 7 | `tick:body` | 32.8 | 44.6 | 426.2 | 426.2 | 2.88 | `(anon) server/zone.js:20112` — `setInterval(() => {` | 108 · 2781 (3) | 65 · 347 | d60-han-on-2 · 1597 |
| 8 | `close:terr` | 40.6 | 37.2 | 71.7 | 71.7 | 1.69 | `generateChunkResources server/chunk.js:659` — `function generateChunkResources(zoneId, biome, cx, cy, chunkSize, harv` | 90000 · 90000 (44) | 54 · 82 | d60-han-on-2 · 1599 |
| 9 | `untracked:_acceptConnection server/zone.js:8388` (`async function _acceptConnection(ws, req, C) {`) | 14.1 | 54.4 | 331.1 | 331.1 | 1.41 | `wireOf server/streams.js:273` — `function wireOf(zoneId) {` | — · — (0) | 84 · 93 | d60-han-on-2 · — |
| 10 | `close:econ:caravan` | 25 | 50.7 | 75 | 75 | 1.33 | `_targetV2 sim/economy-sim-v2.js:879` — `function _targetV2(v, r, ctx) {` | 2241 · 2853 (7) | 74 · 96 | d60-han-on-1 · 30 |
| 11 | `close:events` | 25 | 45.3 | 152.1 | 152.1 | 1.28 | `computeShadowPrices sim/economy-sim-v2.js:995` — `function computeShadowPrices(v) {` | 2295 · 90000 (63) | 59 · 164 | d60-han-on-1 · 1 |
| 12 | `close:caravan_sync` | 15.6 | 57.8 | 156.6 | 156.6 | 1.02 | `_t566OnPaved server/zone.js:524` — `function _t566OnPaved(cx, cy) {` | 2396 · 2995 (28) | 69 · 160 | d60-han-on-1 · 24 |
| 13 | `close:econ:head` | 7.8 | 37.4 | 67.1 | 67.1 | 0.34 | `computeShadowPrices sim/economy-sim-v2.js:995` — `function computeShadowPrices(v) {` | 90000 · 90000 (6) | 65 · 2005 | d60-han-on-2 · 1598 |
| 14 | `untracked:(garbage collector) :0` | 3.1 | 86.3 | 86.3 | 86.3 | 0.19 | `(garbage collector) :0` | 208 · 208 (2) | 94 · 132 | d60-han-on-1 · — |
| 15 | `wildlife.tick` | 1.6 | 117.6 | 117.6 | 117.6 | 0.18 | `pathStep sim/path-core.js:474` — `function pathStep(S, budgetNodes) { return _searchStep(S, budgetNodes ` | — · — (0) | 133 · 133 | d60-han-on-1 · 12 |
| 16 | `roads.onGameTick` | 1.6 | 101.6 | 101.6 | 101.6 | 0.16 | `_flushStepLazy server/roads.js:506` — `function _flushStepLazy(F, budgetMs) {` | 208 · 208 (1) | 132 · 132 | d60-han-on-1 · 10 |
| 17 | `ws:village_donate` | 3.1 | 50 | 50 | 50 | 0.14 | `_vilRowSave server/villages.js:18561` — `function _vilRowSave(v, S, mark) {` | 64 · 64 (2) | 80 · 80 | d60-han-on-2 · 1597 |
| 18 | `untracked:deprecate node:internal/util:175` | 1.6 | 52.1 | 52.1 | 52.1 | 0.08 | `deprecate node:internal/util:175` | — · — (0) | — · — | d60-han-on-1 · — |
| | … 그 밖 1조각 | | | | | 0.06 | | | | |

## 하루 60초 — `d60-nip-off` (판 d60-nip-off-1 · 0.58시간 · 33 ms 넘는 일 830.6번/시간 · 막은 초 59.16초/시간)

| # | 조각 | 번/시간 | 가운데 ms | p99 | 가장 김 | 초/시간 | 무엇을 불렀나(가장 큰 몫) | 요청 늦음 가운데 · 가장 김 ms(n) | 화면 멎음 가운데 · 가장 김 ms | 가장 긴 판 · 날 |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `close:caravan_sync:resume` | 341.9 | 72.8 | 202.6 | 223.3 | 27.74 | `_searchStep sim/path-core.js:351` — `function _searchStep(S, budget) {` | 2435 · 3106 (486) | 89 · 239 | d60-nip-off-1 · 18 |
| 2 | `villages:조각 밖` | 98.4 | 42.6 | 1809.8 | 1809.8 | 7.7 | `board server/trade.js:128` — `function board(ledger, econV2, vil, vid, inventory, numeraire, takeKca` | 1776 · 3106 (90) | 62 · 1826 | d60-nip-off-1 · 1 |
| 3 | `tick:body` | 105.3 | 36.6 | 199.6 | 199.6 | 4.74 | `(anon) server/zone.js:20112` — `setInterval(() => {` | 1757 · 3106 (27) | 65 · 223 | d60-nip-off-1 · 0 |
| 4 | `close:events` | 53.5 | 57.8 | 135.1 | 135.1 | 3.36 | `computeShadowPrices sim/economy-sim-v2.js:995` — `function computeShadowPrices(v) {` | 2114 · 3106 (107) | 71 · 136 | d60-nip-off-1 · 1 |
| 5 | `untracked:(anon) server/zone.js:21852` (`process.on('SIGTERM', () => gracefulShutdown('SIGT`) | 1.7 | 1884.8 | 1884.8 | 1884.8 | 3.25 | `fin server/villages.js:23957` — `const fin = (why) => {` | — · — (0) | — · — | d60-nip-off-1 · — |
| 6 | `close:econ:trade` | 48.4 | 44.6 | 91.2 | 91.2 | 2.39 | `tickTradeV2Steps sim/economy-sim-v2.js:1989` — `function* tickTradeV2Steps(world, day) {` | 1204 · 2684 (14) | 66 · 101 | d60-nip-off-1 · 1 |
| 7 | `close:wx` | 20.7 | 105.7 | 152.3 | 152.3 | 1.91 | `territoryBoundary server/villages.js:3610` — `function territoryBoundary(territory, ccx, ccy) {` | 2661 · 2940 (18) | 117 · 167 | d60-nip-off-1 · 26 |
| 8 | `close:caravan_sync` | 22.4 | 56.6 | 152.1 | 152.1 | 1.47 | `stampCell server/roads.js:116` — `function stampCell(cx, cy) { // +1 답압(랩 roadStamp verbatim) — 등급 반환` | 2574 · 2960 (42) | 81 · 152 | d60-nip-off-1 · 28 |
| 9 | `close:life:쉼표` | 29.4 | 38.1 | 119.5 | 119.5 | 1.28 | `_lifeDailySteps server/villages.js:21801` — `function* _lifeDailySteps(vil) {   // 게임일 경계: 크루·클레임 재대사(디스폰 누수 자가치유) ` | 91 · 208 (7) | 77 · 121 | d60-nip-off-1 · 1 |
| 10 | `close:caravan_sync:cold` | 29.4 | 40.8 | 61.3 | 61.3 | 1.26 | `_t661ReturnPts server/villages.js:6265` — `function _t661ReturnPts(body) {` | 1426 · 2864 (48) | 58 · 72 | d60-nip-off-1 · 11 |
| 11 | `close:terr` | 25.9 | 38.2 | 52.6 | 52.6 | 1.04 | `generateChunkResources server/chunk.js:659` — `function generateChunkResources(zoneId, biome, cx, cy, chunkSize, harv` | 76 · 2940 (11) | 54 · 54 | d60-nip-off-1 · 25 |
| 12 | `close:ore` | 12.1 | 47.2 | 92.1 | 92.1 | 0.68 | `_oreScanRow server/villages.js:7512` — `function _oreScanRow(vil) {` | 189 · 189 (3) | 90 · 100 | d60-nip-off-1 · 1 |
| 13 | `untracked:_acceptConnection server/zone.js:8388` (`async function _acceptConnection(ws, req, C) {`) | 3.5 | 324.5 | 324.5 | 324.5 | 0.62 | `wireOf server/streams.js:273` — `function wireOf(zoneId) {` | — · — (0) | 73 · 73 | d60-nip-off-1 · — |
| 14 | `close:econ:caravan` | 13.8 | 46.2 | 52.5 | 52.5 | 0.6 | `computeShadowPrices sim/economy-sim-v2.js:995` — `function computeShadowPrices(v) {` | 129 · 1956 (4) | 53 · 60 | d60-nip-off-1 · 15 |
| 15 | `close:econ:head` | 12.1 | 47.8 | 65.1 | 65.1 | 0.56 | `computeShadowPrices sim/economy-sim-v2.js:995` — `function computeShadowPrices(v) {` | 55 · 1808 (3) | 74 · 104 | d60-nip-off-1 · 1 |
| 16 | `wildlife.tick` | 3.5 | 82.3 | 82.3 | 82.3 | 0.21 | `(anon) server/zone.js:20112` — `setInterval(() => {` | — · — (0) | 87 · 89 | d60-nip-off-1 · 1 |
| 17 | `bandits.onGameTick` | 3.5 | 53.1 | 53.1 | 53.1 | 0.15 | `(anon) server/zone.js:20112` — `setInterval(() => {` | 123 · 123 (2) | 58 · 59 | d60-nip-off-1 · 1 |
| 18 | `close:econ:vil` | 1.7 | 39.7 | 39.7 | 39.7 | 0.07 | `g server/villages.js:13343` — `const addP = (p) => (n, f, sub, sf) => { const g = () => { _t731Mark(W` | — · — (0) | — · — | d60-nip-off-1 · 1 |
| | … 그 밖 2조각 | | | | | 0.13 | | | | |

## 하루 60초 — `d60-nip-on` (판 d60-nip-on-1 · 0.58시간 · 33 ms 넘는 일 893.1번/시간 · 막은 초 56.67초/시간)

| # | 조각 | 번/시간 | 가운데 ms | p99 | 가장 김 | 초/시간 | 무엇을 불렀나(가장 큰 몫) | 요청 늦음 가운데 · 가장 김 ms(n) | 화면 멎음 가운데 · 가장 김 ms | 가장 긴 판 · 날 |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `close:caravan_sync:resume` | 391.9 | 71.5 | 205.1 | 208.1 | 30.64 | `_searchStep sim/path-core.js:351` — `function _searchStep(S, budget) {` | 2578 · 3026 (428) | 91 · 222 | d60-nip-on-1 · 10 |
| 2 | `villages:조각 밖` | 130.1 | 44.8 | 240.7 | 240.7 | 7.12 | `_t728Meta server/villages.js:23798` — `function _t728Meta() {` | 1876 · 3026 (92) | 66 · 201 | d60-nip-on-1 · 2 |
| 3 | `tick:body` | 117.9 | 37.4 | 255.8 | 255.8 | 5.22 | `(anon) server/zone.js:20112` — `setInterval(() => {` | 99 · 2958 (41) | 61 · 285 | d60-nip-on-1 · 0 |
| 4 | `close:life:쉼표` | 45.1 | 46.1 | 158.2 | 158.2 | 2.78 | `_lifeDailySteps server/villages.js:21801` — `function* _lifeDailySteps(vil) {   // 게임일 경계: 크루·클레임 재대사(디스폰 누수 자가치유) ` | 61 · 157 (13) | 86 · 171 | d60-nip-on-1 · 1 |
| 5 | `close:caravan_sync` | 26 | 92.3 | 133 | 133 | 2.11 | `_t566OnPaved server/zone.js:524` — `function _t566OnPaved(cx, cy) {` | 2426 · 2995 (44) | 114 · 144 | d60-nip-on-1 · 20 |
| 6 | `close:events` | 45.1 | 41.9 | 124.2 | 124.2 | 2.03 | `computeShadowPrices sim/economy-sim-v2.js:995` — `function computeShadowPrices(v) {` | 2516 · 3026 (80) | 58 · 135 | d60-nip-on-1 · 1 |
| 7 | `close:caravan_sync:cold` | 33 | 43.1 | 64.2 | 64.2 | 1.51 | `_searchStep sim/path-core.js:351` — `function _searchStep(S, budget) {` | 2460 · 3026 (34) | 65 · 116 | d60-nip-on-1 · 8 |
| 8 | `close:econ:caravan` | 20.8 | 40.1 | 105.6 | 105.6 | 1 | `_targetV2 sim/economy-sim-v2.js:879` — `function _targetV2(v, r, ctx) {` | 118 · 2792 (5) | 61 · 119 | d60-nip-on-1 · 20 |
| 9 | `close:terr` | 20.8 | 41.8 | 54.4 | 54.4 | 0.84 | `generateChunkResources server/chunk.js:659` — `function generateChunkResources(zoneId, biome, cx, cy, chunkSize, harv` | 47 · 3006 (10) | 63 · 74 | d60-nip-on-1 · 25 |
| 10 | `close:econ:head` | 19.1 | 39.1 | 55.5 | 55.5 | 0.76 | `computeShadowPrices sim/economy-sim-v2.js:995` — `function computeShadowPrices(v) {` | 65 · 69 (5) | 63 · 80 | d60-nip-on-1 · 1 |
| 11 | `close:roads` | 8.7 | 85.1 | 125.8 | 125.8 | 0.72 | `upsertRoadCell server/zone-local-db.js:596` — `function upsertRoadCell(zone, key, v, d) { stmtUpsertRoadCell.run(zone` | 128 · 151 (4) | 97 · 139 | d60-nip-on-1 · 7 |
| 12 | `untracked:_acceptConnection server/zone.js:8388` (`async function _acceptConnection(ws, req, C) {`) | 6.9 | 36.2 | 306.5 | 306.5 | 0.72 | `wireOf server/streams.js:273` — `function wireOf(zoneId) {` | — · — (0) | 71 · 76 | d60-nip-on-1 · — |
| 13 | `close:ore` | 12.1 | 35.6 | 84.9 | 84.9 | 0.56 | `_oreScanRow server/villages.js:7512` — `function _oreScanRow(vil) {` | — · — (0) | 93 · 94 | d60-nip-on-1 · 1 |
| 14 | `bandits.onGameTick` | 6.9 | 33.8 | 36.6 | 36.6 | 0.24 | `(anon) server/zone.js:20112` — `setInterval(() => {` | 82 · 82 (1) | 56 · 56 | d60-nip-on-1 · 1 |
| 15 | `untracked:deprecate node:internal/util:175` | 1.7 | 79.8 | 79.8 | 79.8 | 0.14 | `deprecate node:internal/util:175` | — · — (0) | — · — | d60-nip-on-1 · — |
| 16 | `untracked:(garbage collector) :0` | 1.7 | 47.1 | 47.1 | 47.1 | 0.08 | `(garbage collector) :0` | — · — (0) | 122 · 124 | d60-nip-on-1 · — |
| 17 | `close:econ:trade` | 1.7 | 40.2 | 40.2 | 40.2 | 0.07 | `tickTradeV2Steps sim/economy-sim-v2.js:1989` — `function* tickTradeV2Steps(world, day) {` | 26 · 26 (1) | 51 · 51 | d60-nip-on-1 · 1 |
| 18 | `close:econ:vil` | 1.7 | 36.5 | 36.5 | 36.5 | 0.06 | `_villageBody sim/economy-sim-v2.js:3214` — `function _villageBody(v) {` | 43 · 43 (1) | — · — | d60-nip-on-1 · 1 |
| | … 그 밖 1조각 | | | | | 0.06 | | | | |

## §2 드문 것 — 그날 가장 긴 틱 · 주인

| 판 | 일 | 날 | 마감 벽시계 ms | 그 창 · 그날 가장 긴 틱 ms · 조각 | 무엇을 불렀나 | 이튿날(또는 앞날) 가장 긴 틱 | 요청 늦음 · 멎음 가장 김 |
|---|---|---|---|---|---|---|---|
| ctl-p | 갓 뜬 서버 첫 마감 | 0 | 204.1 | 385.2 · `untracked:_acceptConnection server/zone.js:8388` | `wireOf server/streams.js:273` — `function wireOf(zoneId) {` | — | — · — |
| ctl-p | 갓 뜬 서버 첫 꼬리 마감 | 1 | 517906.2 | 1985 · `villages:조각 밖` | `board server/trade.js:128` — `function board(ledger, econV2, vil, vid, inventory, numeraire, takeKca` | — | 1557 · 2001 |
| ctl-p | 저장하는 틱(주기 저장 타이머 가장 김) (끝 SIGTERM 종료 저장 2605 ms — 손님 없는 때) | — | — | — | — | — | — |
| d24-han-off-1 | 갓 뜬 서버 첫 마감 | 0 | 128.8 | 315 · `untracked:_acceptConnection server/zone.js:8388` | `wireOf server/streams.js:273` — `function wireOf(zoneId) {` | — | — · — |
| d24-han-off-1 | 갓 뜬 서버 첫 꼬리 마감 | 1 | 1244.2 | 211.9 · `close:events` | `ensureShelter server/villages.js:18524` — `function ensureShelter(vid, arrive) {` | — | 903 · 212 |
| d24-han-off-1 | 울타리 섬(봇) | 1 | — | 97.4 · `tick:body` | `activateChunk server/zone.js:959` — `function activateChunk(cx, cy) {` | — | 38 · 106 |
| d24-han-off-1 | 저장하는 틱(주기 저장 타이머 가장 김) (끝 SIGTERM 종료 저장 2207 ms — 손님 없는 때) | — | — | — | — | — | — |
| d24-han-off-2 | 저장에서 다시 뜬 첫 마감 | 1 | 74.7 | 369.1 · `tick:body` | `activateChunk server/zone.js:959` — `function activateChunk(cx, cy) {` | — | — · 392 |
| d24-han-off-2 | 저장에서 다시 뜬 첫 꼬리 마감 | 2 | 2074.8 | 130.4 · `close:caravan_sync:resume` | `_walkResume server/villages.js:5640` — `function _walkResume(key, coarse, budgetMs) {` | — | 1945 · 146 |
| d24-han-off-2 | 울타리 헐림(봇) | 2 | — | 94.7 · `tick:body` | `materializeBuildingsInChunk server/zone.js:924` — `function materializeBuildingsInChunk(cx, cy) {` | 923.9 · `untracked:(anon) server/zone.js:21852` | — · 106 |
| d24-han-off-2 | 저장하는 틱(주기 저장 타이머 가장 김) (끝 SIGTERM 종료 저장 1803 ms — 손님 없는 때) | — | — | — | — | — | — |
| d24-han-on-1 | 갓 뜬 서버 첫 마감 | 0 | 117.5 | 342.5 · `tick:body` | `activateChunk server/zone.js:959` — `function activateChunk(cx, cy) {` | — | — · 359 |
| d24-han-on-1 | 갓 뜬 서버 첫 꼬리 마감 | 1 | 1615.4 | 237.6 · `close:events` | `pickShelterSpot server/villages.js:18495` — `function pickShelterSpot(vid, arrive) {` | — | 1602 · 238 |
| d24-han-on-1 | 울타리 섬(봇) | 1 | — | 1007.9 · `untracked:(anon) server/zone.js:21852` | `fin server/villages.js:23957` — `const fin = (why) => {` | — | — · — |
| d24-han-on-1 | 저장하는 틱(주기 저장 타이머 가장 김) (끝 SIGTERM 종료 저장 2009 ms — 손님 없는 때) | — | — | — | — | — | — |
| d24-han-on-2 | 저장에서 다시 뜬 첫 마감 | 1 | 69.6 | 299.2 · `untracked:_acceptConnection server/zone.js:8388` | `wireOf server/streams.js:273` — `function wireOf(zoneId) {` | — | — · — |
| d24-han-on-2 | 저장에서 다시 뜬 첫 꼬리 마감 | 2 | 2263.9 | 156.3 · `close:caravan_sync:resume` | `_walkResume server/villages.js:5640` — `function _walkResume(key, coarse, budgetMs) {` | — | 2259 · 170 |
| d24-han-on-2 | 울타리 헐림(봇) | 2 | — | 44.4 · `ws:village_donate` | `updateVillageState server/zone-local-db.js:838` — `function updateVillageState(id, econState, population, day) { stmtUpda` | 872 · `untracked:(anon) server/zone.js:21852` | 50 · — |
| d24-han-on-2 | 저장하는 틱(주기 저장 타이머 가장 김) (끝 SIGTERM 종료 저장 1805 ms — 손님 없는 때) | — | — | — | — | — | — |
| d24-nip-off-1 | 갓 뜬 서버 첫 마감 | 0 | 470.9 | 241.7 · `untracked:_acceptConnection server/zone.js:8388` | `wireOf server/streams.js:273` — `function wireOf(zoneId) {` | — | — · — |
| d24-nip-off-1 | 갓 뜬 서버 첫 꼬리 마감 | 1 | 743.5 | 179.1 · `close:events` | `ensureShelter server/villages.js:18524` — `function ensureShelter(vid, arrive) {` | — | 713 · 181 |
| d24-nip-off-1 | 울타리 섬(봇) | 1 | — | 52.6 · `tick:body` | `activateChunk server/zone.js:959` — `function activateChunk(cx, cy) {` | 155.4 · `close:caravan_sync:resume` | 36 · 61 |
| d24-nip-off-1 | 저장하는 틱(주기 저장 타이머 가장 김) (끝 SIGTERM 종료 저장 2210 ms — 손님 없는 때) | — | — | — | — | — | — |
| d24-nip-on-1 | 갓 뜬 서버 첫 마감 | 0 | 266.1 | 255.9 · `untracked:_acceptConnection server/zone.js:8388` | `wireOf server/streams.js:273` — `function wireOf(zoneId) {` | — | — · — |
| d24-nip-on-1 | 갓 뜬 서버 첫 꼬리 마감 | 1 | 1116.6 | 197.7 · `close:events` | `ensureShelter server/villages.js:18524` — `function ensureShelter(vid, arrive) {` | — | 1120 · 200 |
| d24-nip-on-1 | 울타리 섬(봇) | 1 | — | 36.9 · `tick:body` | `updateActiveChunks server/zone.js:776` — `function updateActiveChunks() {` | 169.6 · `close:caravan_sync:resume` | — · 61 |
| d24-nip-on-1 | 저장하는 틱(주기 저장 타이머 가장 김) (끝 SIGTERM 종료 저장 1804 ms — 손님 없는 때) | — | — | — | — | — | — |
| d60-han-off-1 | 갓 뜬 서버 첫 마감 | 0 | 45 | 220.5 · `villages:조각 밖` | `(garbage collector) :0` | — | — · 930 |
| d60-han-off-1 | 갓 뜬 서버 첫 꼬리 마감 | 1 | 307975.6 | 1303.3 · `villages:조각 밖` | `board server/trade.js:128` — `function board(ledger, econV2, vil, vid, inventory, numeraire, takeKca` | — | 2846 · 1319 |
| d60-han-off-1 | 울타리 섬(봇) | 6 | — | 59.3 · `tick:body` | `activateChunk server/zone.js:959` — `function activateChunk(cx, cy) {` | 93.7 · `close:caravan_sync:resume` | 55 · 67 |
| d60-han-off-1 | 울타리 헐림(봇) | 16 | — | 37.7 · `tick:body` | `(anon) server/zone.js:20112` — `setInterval(() => {` | 117.3 · `close:caravan_sync:resume` | — · 51 |
| d60-han-off-1 | 울타리 섬(봇) | 26 | — | 39.7 · `tick:body` | `activateChunk server/zone.js:959` — `function activateChunk(cx, cy) {` | 107.8 · `close:caravan_sync:resume` | — · 51 |
| d60-han-off-1 | 저장하는 틱(주기 저장 타이머 가장 김) (끝 SIGTERM 종료 저장 2607 ms — 손님 없는 때) | — | — | — | — | — | — |
| d60-han-off-2 | 저장에서 다시 뜬 첫 마감 | 1593 | 170384.7 | 168558.9 · `close:bandit` | `_searchStep sim/path-core.js:351` — `function _searchStep(S, budget) {` | 438.8 · `tick:body` | 90000 · 168560 |
| d60-han-off-2 | 저장에서 다시 뜬 첫 꼬리 마감 | 1594 | 11421 | 114.6 · `close:events` | `computeShadowPrices sim/economy-sim-v2.js:995` — `function computeShadowPrices(v) {` | — | — · — |
| d60-han-off-2 | 저장하는 틱(주기 저장 타이머 가장 김) (끝 SIGTERM 종료 저장 6213 ms — 손님 없는 때) | — | — | — | — | — | — |
| d60-han-on-1 | 갓 뜬 서버 첫 마감 | 0 | 43.7 | 220.1 · `tick:body` | `activateChunk server/zone.js:959` — `function activateChunk(cx, cy) {` | — | — · 248 |
| d60-han-on-1 | 갓 뜬 서버 첫 꼬리 마감 | 1 | 9520.8 | 152.1 · `close:events` | `ensureShelter server/villages.js:18524` — `function ensureShelter(vid, arrive) {` | — | 1552 · 164 |
| d60-han-on-1 | 울타리 섬(봇) | 10 | — | 51.1 · `tick:body` | `activateChunk server/zone.js:959` — `function activateChunk(cx, cy) {` | 93.1 · `close:caravan_sync:resume` | — · 70 |
| d60-han-on-1 | 울타리 헐림(봇) | 20 | — | 39.5 · `tick:body` | `activateChunk server/zone.js:959` — `function activateChunk(cx, cy) {` | 508.4 · `close:caravan_sync:resume` | — · 64 |
| d60-han-on-1 | 울타리 섬(봇) | 30 | — | 38.5 · `tick:body` | `activateChunk server/zone.js:959` — `function activateChunk(cx, cy) {` | 70.5 · `close:caravan_sync:resume` | — · 65 |
| d60-han-on-1 | 저장하는 틱(주기 저장 타이머 가장 김) (끝 SIGTERM 종료 저장 2605 ms — 손님 없는 때) | — | — | — | — | — | — |
| d60-han-on-2 | 저장에서 다시 뜬 첫 마감 | 1597 | 169681.1 | 167646.5 · `close:bandit` | `_searchStep sim/path-core.js:351` — `function _searchStep(S, budget) {` | 334 · `tick:body` | 90000 · 167648 |
| d60-han-on-2 | 저장에서 다시 뜬 첫 꼬리 마감 | 1598 | 4356.8 | 4384.4 · `close:caravan_sync:resume` | `_walkResume server/villages.js:5640` — `function _walkResume(key, coarse, budgetMs) {` | — | 90000 · — |
| d60-han-on-2 | 저장하는 틱(주기 저장 타이머 가장 김) (끝 SIGTERM 종료 저장 3210 ms — 손님 없는 때) | — | — | — | — | — | — |
| d60-nip-off-1 | 갓 뜬 서버 첫 마감 | 0 | 173.8 | 39.7 · `close:econ:vil` | `g server/villages.js:13343` — `const addP = (p) => (n, f, sub, sf) => { const g = () => { _t731Mark(W` | 324.5 · `untracked:_acceptConnection server/zone.js:8388` | — · — |
| d60-nip-off-1 | 갓 뜬 서버 첫 꼬리 마감 | 1 | 401440.1 | 1809.8 · `villages:조각 밖` | `board server/trade.js:128` — `function board(ledger, econV2, vil, vid, inventory, numeraire, takeKca` | — | 1808 · 1826 |
| d60-nip-off-1 | 울타리 섬(봇) | 5 | — | 66.4 · `tick:body` | `activateChunk server/zone.js:959` — `function activateChunk(cx, cy) {` | 119.3 · `close:caravan_sync:resume` | — · 75 |
| d60-nip-off-1 | 울타리 헐림(봇) | 15 | — | 34.8 · `tick:body` | `(anon) server/zone.js:20112` — `setInterval(() => {` | 202.6 · `close:caravan_sync:resume` | — · — |
| d60-nip-off-1 | 울타리 섬(봇) | 25 | — | 36 · `tick:body` | `updateActiveChunks server/zone.js:776` — `function updateActiveChunks() {` | 170.9 · `close:caravan_sync:resume` | — · — |
| d60-nip-off-1 | 저장하는 틱(주기 저장 타이머 가장 김) (끝 SIGTERM 종료 저장 3009 ms — 손님 없는 때) | — | — | — | — | — | — |
| d60-nip-on-1 | 갓 뜬 서버 첫 마감 | 0 | 209.9 | 158.2 · `close:life:쉼표` | `_lifeDailySteps server/villages.js:21801` — `function* _lifeDailySteps(vil) {   // 게임일 경계: 크루·클레임 재대사(디스폰 누수 자가치유) ` | 306.5 · `untracked:_acceptConnection server/zone.js:8388` | — · 171 |
| d60-nip-on-1 | 갓 뜬 서버 첫 꼬리 마감 | 1 | 15174.4 | 180.7 · `villages:조각 밖` | `board server/trade.js:128` — `function board(ledger, econV2, vil, vid, inventory, numeraire, takeKca` | — | 2496 · 192 |
| d60-nip-on-1 | 울타리 섬(봇) | 10 | — | 37.8 · `tick:body` | `updateActiveChunks server/zone.js:776` — `function updateActiveChunks() {` | 142.6 · `tick:body` | — · — |
| d60-nip-on-1 | 울타리 헐림(봇) | 20 | — | 46.1 · `tick:body` | `(anon) server/zone.js:20112` — `setInterval(() => {` | 208 · `close:caravan_sync:resume` | — · 59 |
| d60-nip-on-1 | 울타리 섬(봇) | 30 | — | 39.4 · `close:econ:head` | `head sim/economy-sim-v2.js:3189` — `head() {` | 96.6 · `close:caravan_sync` | 69 · 55 |
| d60-nip-on-1 | 저장하는 틱(주기 저장 타이머 가장 김) (끝 SIGTERM 종료 저장 2806 ms — 손님 없는 때) | — | — | — | — | — | — |
| war-han-off | 갓 뜬 서버 첫 마감 | 0 | 182.5 | 337.8 · `untracked:_acceptConnection server/zone.js:8388` | `wireOf server/streams.js:273` — `function wireOf(zoneId) {` | — | — · — |
| war-han-off | 갓 뜬 서버 첫 꼬리 마감 | 1 | 485501.9 | 1779.6 · `villages:조각 밖` | `board server/trade.js:128` — `function board(ledger, econV2, vil, vid, inventory, numeraire, takeKca` | — | 1107 · 1796 |
| war-han-off | 전쟁 시작(선포 +1) | 2 | — | 122.3 · `villages:조각 밖` | `(anon) server/zone.js:20112` — `setInterval(() => {` | 1779.6 · `villages:조각 밖` | 1293 · 78 |
| war-han-off | 저장하는 틱(주기 저장 타이머 가장 김) (끝 SIGTERM 종료 저장 2407 ms — 손님 없는 때) | — | — | — | — | — | — |
| war-han-on | 갓 뜬 서버 첫 마감 | 0 | 119.2 | 332 · `untracked:_acceptConnection server/zone.js:8388` | `wireOf server/streams.js:273` — `function wireOf(zoneId) {` | — | — · — |
| war-han-on | 갓 뜬 서버 첫 꼬리 마감 | 1 | 10853.5 | 171.7 · `close:events` | `ensureShelter server/villages.js:18524` — `function ensureShelter(vid, arrive) {` | — | 2845 · 173 |
| war-han-on | 전쟁 시작(선포 +1) | 2 | — | 253.8 · `close:econ` | `_t681Flush server/villages.js:12772` — `function _t681Flush() {` | 195.1 · `close:life:쉼표` | 270 · 267 |
| war-han-on | 저장하는 틱(주기 저장 타이머 가장 김) (끝 SIGTERM 종료 저장 3004 ms — 손님 없는 때) | — | — | — | — | — | — |

## §3 플레이어가 겪는 것 — 판마다

| 판 | 요청 n | 가운데 · p99 · 가장 김 ms | 가장 김 종류 · 그때 주인 | 답 없음(90초) · 마감 중 거절 | 화면 멎음 가장 김 ms · 주인 | 멎음 >100 · >500 ms 수 | 핑 평균 · 가장 김 |
|---|---|---|---|---|---|---|---|
| ctl-p | 9163 | 4 · 94 · 3451 | donate · `close:caravan_sync:cold` 671.6 | 0 · 443 | 2001 · `villages:조각 밖` 1985 | 282 · 15 | 7.8 · 2083 |
| d24-han-off-1 | 15582 | 4 · 26 · 903 | donate · `close:events` 211.9 | 0 · 0 | 1327 · — | 18 · 3 | 4.1 · 418 |
| d24-han-off-2 | 15773 | 4 · 20 · 1996 | trade · `close:caravan_sync:resume` 77.4 | 0 · 0 | 1235 · — | 37 · 3 | 2.4 · 334 |
| d24-han-on-1 | 15583 | 4 · 25 · 1602 | donate · `close:events` 237.6 | 0 · 0 | 1304 · — | 22 · 3 | 4.1 · 486 |
| d24-han-on-2 | 15746 | 4 · 21 · 2259 | trade · `close:caravan_sync:resume` 156.3 | 0 · 0 | 1444 · — | 27 · 3 | 2.4 · 492 |
| d24-nip-off-1 | 15644 | 4 · 25 · 723 | donate · `close:caravan_sync:resume` 155.4 | 0 · 0 | 258 · `tick:body` 235 | 18 · 0 | 4 · 414 |
| d24-nip-on-1 | 15641 | 4 · 26 · 1120 | view · `close:events` 197.7 | 0 · 0 | 226 · — | 17 · 0 | 4 · 468 |
| d60-han-off-1 | 13493 | 3 · 144 · 3095 | donate · `close:caravan_sync:resume` 221.2 | 0 · 417 | 1319 · `villages:조각 밖` 1303.3 | 205 · 9 | 5.4 · 1395 |
| d60-han-off-2 | 182 | 8 · 54 · 69 | donate · `ws:village_donate` 72.2 | 10 · 0 | 168560 · `close:bandit` 168558.9 | 15 · 9 | 11.6 · 270 |
| d60-han-on-1 | 14976 | 3 · 80 · 2995 | donate · `close:caravan_sync:resume` 128.5 | 0 · 99 | 992 · — | 235 · 6 | 5 · 434 |
| d60-han-on-2 | 176 | 15 · 54 · 64 | donate · `ws:village_donate` 50 | 10 · 0 | 167648 · `close:bandit` 167646.5 | 12 · 9 | 17.9 · 197 |
| d60-nip-off-1 | 13214 | 5 · 87 · 3106 | donate · `close:caravan_sync:resume` 159.2 | 0 · 453 | 1826 · `villages:조각 밖` 1809.8 | 260 · 3 | 7.9 · 1830 |
| d60-nip-on-1 | 14414 | 5 · 80 · 3026 | donate · `close:caravan_sync:resume` 170.9 | 0 · 174 | 285 · `tick:body` 255.8 | 325 · 0 | 7.7 · 341 |
| war-han-off | 9150 | 4 · 90 · 3324 | view · `close:caravan_sync:cold` 613.6 | 0 · 432 | 1796 · `villages:조각 밖` 1779.6 | 253 · 12 | 6.7 · 1830 |
| war-han-on | 10219 | 5 · 154 · 3062 | donate · `close:caravan_sync:resume` 234.8 | 0 · 188 | 1070 · `tick:body` 60.1 | 352 · 18 | 7.7 · 728 |

## §4 켬(T1503_DIST_KEEP=1 · T1503_CLOSE_SLICE=1) ↔ 끔 — 순위가 어떻게 바뀌나 (초/시간 순위 · 끔 위 8 ∪ 켬 위 8)

### `d60-han`

| 조각 | 끔 순위 | 켬 순위 | 끔 초/시간 · 가장 김 | 켬 초/시간 · 가장 김 |
|---|---|---|---|---|
| `close:bandit` | 1 | 1 | 262.19 · 168558.9 | 261.85 · 167646.5 |
| `close:caravan_sync:resume` | 2 | 2 | 22.59 · 490.6 | 32.22 · 4384.4 |
| `close:caravan_sync:cold` | 3 | 3 | 6.42 · 414 | 6.69 · 122.9 |
| `villages:조각 밖` | 4 | 6 | 5.26 · 1303.3 | 3.59 · 108.5 |
| `tick:body` | 5 | 7 | 3.39 · 538.9 | 2.88 · 426.2 |
| `close:events` | 6 | 11 | 2.82 · 123.8 | 1.28 · 152.1 |
| `close:roads` | 7 | 5 | 2.65 · 1704.9 | 4.07 · 2002.3 |
| `untracked:(anon) server/zone.js:21852` | 8 | — | 2.63 · 1693.5 | — |
| `close:life:쉼표` | 9 | 4 | 2.44 · 104.3 | 4.31 · 208.2 |
| `close:terr` | 11 | 8 | 1.94 · 66.7 | 1.69 · 71.7 |

### `d60-nip`

| 조각 | 끔 순위 | 켬 순위 | 끔 초/시간 · 가장 김 | 켬 초/시간 · 가장 김 |
|---|---|---|---|---|
| `close:caravan_sync:resume` | 1 | 1 | 27.74 · 223.3 | 30.64 · 208.1 |
| `villages:조각 밖` | 2 | 2 | 7.7 · 1809.8 | 7.12 · 240.7 |
| `tick:body` | 3 | 3 | 4.74 · 199.6 | 5.22 · 255.8 |
| `close:events` | 4 | 6 | 3.36 · 135.1 | 2.03 · 124.2 |
| `untracked:(anon) server/zone.js:21852` | 5 | — | 3.25 · 1884.8 | — |
| `close:econ:trade` | 6 | 17 | 2.39 · 91.2 | 0.07 · 40.2 |
| `close:wx` | 7 | — | 1.91 · 152.3 | — |
| `close:caravan_sync` | 8 | 5 | 1.47 · 152.1 | 2.11 · 133 |
| `close:life:쉼표` | 9 | 4 | 1.28 · 119.5 | 2.78 · 158.2 |
| `close:caravan_sync:cold` | 10 | 7 | 1.26 · 61.3 | 1.51 · 64.2 |
| `close:econ:caravan` | 14 | 8 | 0.6 · 52.5 | 1 · 105.6 |

### `d24-han`

| 조각 | 끔 순위 | 켬 순위 | 끔 초/시간 · 가장 김 | 켬 초/시간 · 가장 김 |
|---|---|---|---|---|
| `tick:body` | 1 | 2 | 1.71 · 369.1 | 1.56 · 342.5 |
| `close:life:쉼표` | 2 | 3 | 0.8 · 83.2 | 1.05 · 110.2 |
| `untracked:(anon) server/zone.js:21852` | 3 | 1 | 0.79 · 923.9 | 1.62 · 1007.9 |
| `untracked:_acceptConnection server/zone.js:8388` | 4 | 4 | 0.79 · 315 | 0.7 · 304.5 |
| `close:caravan_sync:cold` | 5 | 5 | 0.67 · 108.5 | 0.69 · 139.5 |
| `close:caravan_sync:resume` | 6 | 6 | 0.53 · 130.4 | 0.52 · 156.3 |
| `close:events` | 7 | 7 | 0.36 · 211.9 | 0.28 · 237.6 |
| `close:econ:trade` | 8 | 10 | 0.33 · 201.7 | 0.06 · 74.2 |
| `villages:조각 밖` | 9 | 8 | 0.21 · 86 | 0.19 · 98.5 |

### `d24-nip`

| 조각 | 끔 순위 | 켬 순위 | 끔 초/시간 · 가장 김 | 켬 초/시간 · 가장 김 |
|---|---|---|---|---|
| `tick:body` | 1 | 1 | 2.04 · 235 | 2.37 · 192.6 |
| `close:events` | 2 | 3 | 0.55 · 179.1 | 0.48 · 197.7 |
| `close:caravan_sync:resume` | 3 | 2 | 0.53 · 155.4 | 0.49 · 169.6 |
| `untracked:_acceptConnection server/zone.js:8388` | 4 | 4 | 0.42 · 241.7 | 0.44 · 255.9 |
| `close:caravan_sync:cold` | 5 | 6 | 0.3 · 50.6 | 0.24 · 52.4 |
| `close:econ:trade` | 6 | 8 | 0.23 · 85.3 | 0.1 · 57.4 |
| `villages:조각 밖` | 7 | 5 | 0.23 · 50.5 | 0.28 · 81 |
| `close:life:쉼표` | 8 | 9 | 0.18 · 34.6 | 0.06 · 34.7 |
| `bandits.onGameTick` | 9 | 7 | 0.13 · 38.5 | 0.2 · 41 |

### `d60-all`

| 조각 | 끔 순위 | 켬 순위 | 끔 초/시간 · 가장 김 | 켬 초/시간 · 가장 김 |
|---|---|---|---|---|
| `close:bandit` | 1 | 1 | 137.94 · 168558.9 | 137.77 · 167646.5 |
| `close:caravan_sync:resume` | 2 | 2 | 25.03 · 490.6 | 31.47 · 4384.4 |
| `villages:조각 밖` | 3 | 3 | 6.42 · 1809.8 | 5.26 · 240.7 |
| `tick:body` | 4 | 5 | 4.03 · 538.9 | 3.99 · 426.2 |
| `close:caravan_sync:cold` | 5 | 4 | 3.97 · 414 | 4.24 · 122.9 |
| `close:events` | 6 | 8 | 3.08 · 135.1 | 1.64 · 152.1 |
| `untracked:(anon) server/zone.js:21852` | 7 | — | 2.93 · 1884.8 | — |
| `close:econ:trade` | 8 | 21 | 2.14 · 114.3 | 0.03 · 40.2 |
| `close:life:쉼표` | 10 | 6 | 1.89 · 119.5 | 3.58 · 208.2 |
| `close:roads` | 12 | 7 | 1.4 · 1704.9 | 2.48 · 2002.3 |

### `d24-all`

| 조각 | 끔 순위 | 켬 순위 | 끔 초/시간 · 가장 김 | 켬 초/시간 · 가장 김 |
|---|---|---|---|---|
| `tick:body` | 1 | 1 | 1.82 · 369.1 | 1.83 · 342.5 |
| `untracked:_acceptConnection server/zone.js:8388` | 2 | 4 | 0.66 · 315 | 0.61 · 304.5 |
| `close:life:쉼표` | 3 | 3 | 0.59 · 83.2 | 0.72 · 110.2 |
| `close:caravan_sync:cold` | 4 | 5 | 0.55 · 108.5 | 0.54 · 139.5 |
| `close:caravan_sync:resume` | 5 | 6 | 0.53 · 155.4 | 0.51 · 169.6 |
| `untracked:(anon) server/zone.js:21852` | 6 | 2 | 0.53 · 923.9 | 1.08 · 1007.9 |
| `close:events` | 7 | 7 | 0.42 · 211.9 | 0.35 · 237.6 |
| `close:econ:trade` | 8 | 9 | 0.3 · 201.7 | 0.08 · 74.2 |
| `villages:조각 밖` | 9 | 8 | 0.22 · 86 | 0.22 · 98.5 |

## §5 한 번이 가장 긴 것 — 실시계 본판 전체(하루 24분 · 60초 · 첫 마감 · 울타리 날 포함)

### 끔

| # | 조각 | ms | 판 · 날 | 무엇을 불렀나 | 요청 늦음 · 멎음 가장 김 |
|---|---|---|---|---|---|
| 1 | `close:bandit` | 168558.9 | d60-han-off-2 · 1594 | `_searchStep sim/path-core.js:351` — `function _searchStep(S, budget) {` | 90000 · 168560 |
| 2 | `untracked:(anon) server/zone.js:21852` | 1884.8 | d60-nip-off-1 · — | `fin server/villages.js:23957` — `const fin = (why) => {` | — · — |
| 3 | `villages:조각 밖` | 1809.8 | d60-nip-off-1 · 1 | `board server/trade.js:128` — `function board(ledger, econV2, vil, vid, inventory, numeraire, takeKca` | 1808 · 1826 |
| 4 | `close:roads` | 1704.9 | d60-han-off-2 · 1594 | `villageOfCell server/villages.js:18539` — `function villageOfCell(cx, cy) {` | 90000 · 168560 |
| 5 | `tick:body` | 538.9 | d60-han-off-2 · 1593 | `(anon) server/zone.js:20112` — `setInterval(() => {` | — · — |
| 6 | `close:caravan_sync:resume` | 490.6 | d60-han-off-1 · 4 | `_walkCellBlocked server/villages.js:5610` — `function _walkCellBlocked(cx, cy) {` | 1279 · 506 |
| 7 | `close:caravan_sync:cold` | 414 | d60-han-off-1 · 8 | `_walkCellBlocked server/villages.js:5610` — `function _walkCellBlocked(cx, cy) {` | 2493 · 419 |
| 8 | `untracked:_acceptConnection server/zone.js:8388` | 342.3 | d60-han-off-2 · — | `wireOf server/streams.js:273` — `function wireOf(zoneId) {` | — · — |
| 9 | `close:events` | 211.9 | d24-han-off-1 · 1 | `ensureShelter server/villages.js:18524` — `function ensureShelter(vid, arrive) {` | 903 · 212 |
| 10 | `close:econ:trade` | 201.7 | d24-han-off-1 · 1 | `tickTradeV2Steps sim/economy-sim-v2.js:1989` — `function* tickTradeV2Steps(world, day) {` | 225 · 209 |

### 켬

| # | 조각 | ms | 판 · 날 | 무엇을 불렀나 | 요청 늦음 · 멎음 가장 김 |
|---|---|---|---|---|---|
| 1 | `close:bandit` | 167646.5 | d60-han-on-2 · 1598 | `_searchStep sim/path-core.js:351` — `function _searchStep(S, budget) {` | 90000 · 167648 |
| 2 | `close:caravan_sync:resume` | 4384.4 | d60-han-on-2 · 1598 | `_walkResume server/villages.js:5640` — `function _walkResume(key, coarse, budgetMs) {` | 90000 · — |
| 3 | `close:roads` | 2002.3 | d60-han-on-2 · 1598 | `villageOfCell server/villages.js:18539` — `function villageOfCell(cx, cy) {` | 90000 · 167648 |
| 4 | `untracked:(anon) server/zone.js:21852` | 1007.9 | d24-han-on-1 · — | `fin server/villages.js:23957` — `const fin = (why) => {` | — · — |
| 5 | `tick:body` | 426.2 | d60-han-on-2 · 1597 | `(anon) server/zone.js:20112` — `setInterval(() => {` | — · — |
| 6 | `untracked:_acceptConnection server/zone.js:8388` | 331.1 | d60-han-on-2 · — | `wireOf server/streams.js:273` — `function wireOf(zoneId) {` | — · — |
| 7 | `villages:조각 밖` | 240.7 | d60-nip-on-1 · 2 | `board server/trade.js:128` — `function board(ledger, econV2, vil, vid, inventory, numeraire, takeKca` | 601 · 201 |
| 8 | `close:events` | 237.6 | d24-han-on-1 · 1 | `pickShelterSpot server/villages.js:18495` — `function pickShelterSpot(vid, arrive) {` | 1602 · 238 |
| 9 | `close:life:쉼표` | 208.2 | d60-han-on-1 · 1 | `straightPathClear server/zone.js:4798` — `function straightPathClear(x0, y0, x1, y1, floor) {` | — · 225 |
| 10 | `close:caravan_sync` | 156.6 | d60-han-on-1 · 24 | `_t566OnPaved server/zone.js:524` — `function _t566OnPaved(cx, cy) {` | 2653 · 160 |

## §6 관찰기 무변 — 귀 없음(ctl-np) ↔ 귀 + 샘플러(ctl-p) · 하루 60초 · 한반도 · 끔 · 같은 시각 나란히

| 판 | 시간 | 제품 /perf 틱 ≥33 ms 가장 김 · 번/시간 · 초/시간 | 루프 지연 가장 김 | 화면 멎음 가장 김 · >100 번/시간 | 요청 가운데 · p99 · 가장 김 | 귀 긴 일 가장 김 · 번/시간 |
|---|---|---|---|---|---|---|
| ctl-np | 0.42 | 1678 · 841.5 · 66.09 | 1708 | 1692 · 651.3 | 4 · 92 · 3080 | — · — |
| ctl-p | 0.42 | 1985 · 836.6 · 67.46 | 2025 | 2001 · 670.2 | 4 · 94 · 3451 | 1985 · 827.1 |

판 쪽 관측 문(순위 밖): `http:/perf` 33 ms 넘음 234번 · 가장 김 73.2 ms · `http:/startinfo` 33 ms 넘음 4번 · 가장 김 148.5 ms

## §7 판

| 판 | 끝 | 팔 | 존 | 하루 ms | 마디 | 저장에서 | 귀 · 샘플러 | 시간 | 부팅 ms | 마을 | 봇 | 날 | 마감 | 긴 일(U) | 샘플러 덮음 | 울타리 | 존 종료 · ms | 오류 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| ctl-np | 0 1560 | off | hanbando | 60000 | 1 | — | — · — | 0.42 | 41357 | 51 | 8 | — | 0 | 0(0) | — | — | 0 · 2005 | — |
| ctl-p | 0 1562 | off | hanbando | 60000 | 1 | — | ○ · ○ | 0.42 | 42457 | 51 | 8 | 0~18 | 6079 | 355(4) | 1376703 · 1 | — | 0 · 2605 | — |
| d24-han-off-1 | 0 2144 | off | hanbando | 1440000 | 1 | — | ○ · ○ | 0.58 | 44992 | 51 | 8 | 0~1 | 394 | 50(5) | 1866595 · 0.9 | place○ | 0 · 2207 | — |
| d24-han-off-2 | 0 2142 | off | hanbando | 1440000 | 2 | ○ | ○ · ○ | 0.58 | 36079 | 51 | 8 | 1~3 | 770 | 107(8) | 1884026 · 1 | raze○ | 0 · 1803 | — |
| d24-han-on-1 | 0 2142 | on | hanbando | 1440000 | 1 | — | ○ · ○ | 0.58 | 44910 | 51 | 8 | 0~1 | 406 | 56(5) | 1866811 · 0.9 | place○ | 0 · 2009 | — |
| d24-han-on-2 | 0 2142 | on | hanbando | 1440000 | 2 | ○ | ○ · ○ | 0.58 | 35699 | 51 | 8 | 1~3 | 770 | 52(7) | 1883593 · 0.9 | raze○ | 0 · 1805 | — |
| d24-nip-off-1 | 0 2144 | off | nippon | 1440000 | 1 | — | ○ · ○ | 0.58 | 51409 | 36 | 8 | 0~2 | 600 | 87(2) | 1882674 · 0.9 | place○ | 0 · 2210 | — |
| d24-nip-on-1 | 0 2144 | on | nippon | 1440000 | 1 | — | ○ · ○ | 0.58 | 51988 | 36 | 8 | 0~2 | 602 | 104(2) | 1883841 · 1 | place○ | 0 · 1804 | — |
| d60-han-off-1 | 0 2146 | off | hanbando | 60000 | 1 | — | ○ · ○ | 0.59 | 27737 | 51 | 8 | 0~31 | 11669 | 471(3) | 1930046 · 1 | place○ raze○ place○ | 0 · 2607 | — |
| d60-han-off-2 | 0 257 | off | hanbando | 60000 | 2 | ○ | ○ · ○ | 0.06 | 38850 | 51 | 8 | 1593~1594 | 9 | 37(9) | 218328 · 1 | — | 0 · 6213 | — |
| d60-han-on-1 | 0 2143 | on | hanbando | 60000 | 1 | — | ○ · ○ | 0.58 | 28610 | 51 | 8 | 0~35 | 13847 | 478(5) | 1928513 · 1 | place○ raze○ place○ | 0 · 2605 | — |
| d60-han-on-2 | 0 252 | on | hanbando | 60000 | 2 | ○ | ○ · ○ | 0.06 | 38352 | 51 | 8 | 1597~1599 | 10 | 33(9) | 215047 · 1 | — | 0 · 3210 | — |
| d60-nip-off-1 | 0 2143 | off | nippon | 60000 | 1 | — | ○ · ○ | 0.58 | 53017 | 36 | 8 | 0~30 | 8688 | 512(3) | 1882617 · 1 | place○ raze○ place○ | 0 · 3009 | — |
| d60-nip-on-1 | 0 2143 | on | nippon | 60000 | 1 | — | ○ · ○ | 0.58 | 52531 | 36 | 8 | 0~35 | 10501 | 532(7) | 1882495 · 1 | place○ raze○ place○ | 0 · 2806 | — |
| war-han-off | 0 1567 | off · WAR_FIXTURE=auto | hanbando | 60000 | 1 | — | ○ · ○ | 0.42 | 39971 | 51 | 8 | 0~18 | 6123 | 323(8) | 1375286 · 1 | — | 0 · 2407 | — |
| war-han-on | 0 1574 | on · WAR_FIXTURE=auto | hanbando | 60000 | 1 | — | ○ · ○ | 0.42 | 40985 | 51 | 8 | 0~25 | 9305 | 451(7) | 1382494 · 1 | — | 0 · 3004 | — |
