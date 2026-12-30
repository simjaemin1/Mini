#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @nightly A   ← 야간 세 밤 분할(T238) · 넣을 때 A 22 · B 23 · C 26 — 적은 쪽(실서버 판 하나 · 실클라 하나 · 판당 2 ~ 3분)
// === scripts/e2e-next-step.js — T1064 「지금 할 일」 칸 — 실클라 하나로 새 게스트의 첫 걸음을 따라간다 ====================
//
// ★왜 [재민 11-01 · 카드 T1064] "마을 앞에 스폰되면 제대로 보여 주는 게 없다."
//   단위 하네스(`test-t1064-next-step`)는 고르기 · 그리기를 제품 글자로 잰다. 이 하네스는 **진짜 서버 · 진짜 로비 · 진짜 화면**에서
//   서버가 보낸 대본(`onboarding_state` · 촌장 첫 인사)이 그 칸에 **그대로** 서는가를 잰다(보이는 것 = 일어난 것).
//
// ★재는 것(새 게스트 한 명 · 로비 「아무 곳이나(추천)」 원클릭):
//   ① 도착 — welcome 손잡이(`uiCfg.nextStep`) · 칸이 선다 · "마을로 들어가기" · 자리 = 고른 마을 이름 ·
//      목표 = **시작 화면이 준 마을 중심**(/startinfo 의 cx · cy + 존 오프셋 — 클라 계산과 따로 잰다) · 화살이 보이고 그 돌림 = 화면에서 목표 쪽 ·
//      칸이 화면 안 · 지도 판 · 알림 판 · 왼쪽 HUD 와 안 겹친다 · 글자 크기
//   ② 마을 안 — 그 마을 게이트에 들면 촌장 첫 인사(서버 한 통)가 오고 칸이 **그 한 통대로** 넘어간다(의뢰가 있으면 의뢰 · 없으면 쉼터) ·
//      화살이 숨는다 · 자리 = "마을 안" · 의뢰면 품목 이름이 촌장 말에 있는 그 이름
//   ③ 다시 어귀 — 도착 지점으로 돌아오면 자리 = 나루터/어귀 · 의뢰면 화살이 다시 마을 쪽
//   ④ 손잡이 — 클라 `uiCfg.nextStep` 을 걷으면(= `T1064_NEXT_STEP=0` welcome) 칸이 숨고, 되돌리면 선다
//   ── ★[T1086 2026-11-02 · 넓힘] 첫 의뢰 뒤 바로 — 마을 가입 · 사유지 터 잡기(★재민 11-01 "강하게 유도") ──
//   ⑤ 첫 의뢰 — 시작 마을 게시판 의뢰 하나를 **진짜 Shift N** 으로 다 채우면 빈터 권리 · 권함이 그 자리에서 선다(종전 3 · 12) ·
//      촌장 한 통에 권함 · 빈터 줄(하게체 · 서버 정본 문장)
//   ⑥ 마을 가입 — 칸이 "마을 가입" + 단추 · 단추를 **진짜로 눌러** 마을 사람이 된다(받아들인 말 "오늘부터 …") · 칸이 "사유지 터 잡기"로 ·
//      목표 = 시작 화면이 준 도착 지점(서버 빈터 중심 · 따로 셈)
//   ⑦ 사유지 터 잡기 — 빈터 안 · 재료 모자람이면 단추 없음 · 무엇이 몇 개 · 재료가 되면 "터 잡기" 단추 · 눌러 터가 선다(서버 claim_added) ·
//      칸이 "내 집 짓기"로
//   ⑧ 누른 수 — 첫 의뢰부터 가입 · 터까지 누른 곳 수를 한 줄로(보고 ② 걸음 수 표의 '고친 뒤' 판 · `T1086_STEPS`)
//   ⑨ 페이지 오류 0
// ★자명 통과 금지: ① 목표는 클라가 쓰는 함수가 아니라 서버 /startinfo 로 따로 세운다 · ② 는 인사 한 통이 **온 뒤**에만 판정한다 ·
//   ⑤ 는 의뢰 전에 빈터 · 권함이 없음을 먼저 잰다 · ⑥ ⑦ 은 단추를 실제로 누르고 서버가 돌려준 것(소속 말 · 사유지)으로만 판정한다.
//
// 실행: node scripts/e2e-next-step.js [--headed]   (E2E_BROWSER=webkit 이면 WebKit)
'use strict';
if (require.main === module) require('./lib-port').hold(3010, 3020);   // [T1288] 제품 고정 포트(존 설정 · central 기본) — 띄우는 동안 이 기계에서 혼자 쥔다(나란히 돌면 줄 선다 · `lib-port.hold`)
process.env.T1392_FIRST_LOT = process.env.T1392_FIRST_LOT || '0';   // ★[T1428] 이 판은 한 칸 선포를 전제로 쓴다 — 첫 집터(-on 가지에서 돌봄과 같이 켬 기본 후보)는 글자로 끈다(제 하네스 test-t1392-first-lot · e2e-first30 이 잰다)
const path = require('path');
const NM = require('./lib-notice-mark');   // [T1367] 표지 뒤 알림 · 조건 기다림("마지막 알림 N줄" 대신)
const fs = require('fs');
const { spawn } = require('child_process');
const FB = require('./fixture-boot');            // ★T349 기동 기다리기 정본

const ROOT = path.join(__dirname, '..');
const SHOTS = '/tmp/e2e-next-step-shots';
fs.mkdirSync(SHOTS, { recursive: true });
const HEADED = process.argv.includes('--headed');
// ★★[T1353 · T1341 회부 7] 손잡이 따라 두 대본 — `T1341_OWN_HOUSE=1`(또는 `--own`)이면 켬 대본(아래 `ownFlow` — 제 집 줄기 → 의뢰 · 받아들임), 아니면 종전 ①~⑨ 그대로.
//   켬 대본(화살 판 · T1204 끔 그대로): Ⓐ 도착 칸 "집터 재료 모으기" · 화살 = 서버가 고른 나무 쪽 Ⓑ 나무가 차면 바위 쪽 · 다 차면 "집터 잡기" 단추를 진짜로 눌러 터
//   Ⓒ 움집 터파기가 서면 마을 줄기 Ⓓ 손잡이(칸 걷기 · 되돌리기) Ⓔ 첫 의뢰(진짜 Shift N) = 받아들임 +1 · 빈터 0 · 짐 = 낸 것만 Ⓕ 가입 단추 → "받아들임 n" 칸 Ⓖ 누른 곳 · 페이지 오류 0.
const OWN = process.env.T1341_OWN_HOUSE === '1' || process.argv.includes('--own');
const CPORT = 3010, ZPORT = 3020;
const CDB = `/tmp/e2e-next-step-central-${process.pid}.db`, ZDB = `/tmp/e2e-next-step-zone-${process.pid}.db`;
for (const f of [CDB, ZDB]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) {} }

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const pre = (c, m, x) => { if (!c) { fail++; console.log('  ✗ [상황] ' + m + (x !== undefined ? `  ${x}` : '')); } else console.log('  · [상황] ' + m + (x !== undefined ? `  ${x}` : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const procs = [];
function boot(name, file, env) {
  const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] });
  p.stdout.on('data', (b) => { const s = String(b); if (/up on/.test(s)) process.stdout.write(`  [${name}] ${s.trim().slice(0, 100)}\n`); });
  p.stderr.on('data', () => {});
  procs.push(p); return p;
}
function shutdown() { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } }
process.on('exit', shutdown);
// ══ ★★[T1353] 켬 대본 — 제 집 줄기 → 의뢰(받아들임만) · 판정은 서버가 돌려준 것(상태 · 짐 · claim_added · building_added)으로만 ══════
async function ownFlow({ page, V, OFF, nx, box, snap, errs }) {
  const onbS = () => page.evaluate(() => window.__onbState || null);
  const inv = () => page.evaluate(() => Object.assign({}, (window.__getInv && window.__getInv()) || {}));
  const tp = (x, y) => page.evaluate(([a, b]) => window.__sendPrimary({ type: 'teleport_debug', x: a, y: b }), [x, y]);
  const give = (items, tools) => page.evaluate(([it, tl]) => window.__sendPrimary({ type: '__e2e_give', items: it, tools: tl || [] }), [items, tools || []]);
  const waitNext = async (pred, ms) => { let n = null; for (let i = 0; i < (ms || 15000) / 300; i++) { n = await nx(); if (n && pred(n)) return n; await sleep(300); } return n; };
  const arrowTo = async (t) => {   // 화살 돌림 = 화면에서 목표 쪽인가(종전 ① 과 같은 자)
    const b = await box();
    const ang = await page.evaluate((q) => { const me = myAbsPredicted, a = window.__w2s(q.x, q.y), c = window.__w2s(me.x, me.y); return Math.atan2(a.py - c.py, a.px - c.px); }, t);
    const xf = /rotate\((-?[\d.]+)rad\)/.exec(b.arrowXf || '');
    return { shown: b.arrowShown, ok: !!(b.arrowShown && xf && Math.abs(+xf[1] - ang) < 0.05), got: xf ? +xf[1] : null, want: +ang.toFixed(3) };
  };
  const presses = [];
  console.log('\nⒶ 도착 — 칸이 제 집 재료부터(켬)');
  const n1 = await waitNext((n) => n.stage === 'gather', 20000);
  const s1 = await onbS(), O = s1 && s1.own;
  pre(!!O && !!O.cost && !!O.tree && !!O.rock, '서버 대본 상태에 own 칸(집터 값 · 가까운 나무 · 바위)', JSON.stringify(O && { cost: O.cost, need: O.need }));
  ok(!!n1 && n1.stage === 'gather' && n1.item === '집터 재료 모으기', '★칸이 선다 — "집터 재료 모으기"(촌장 앞 · 의뢰 앞)', JSON.stringify(n1 && [n1.stage, n1.item]));
  const tree = O && O.tree ? { x: O.tree.x + OFF.x, y: O.tree.y + OFF.y } : null;
  ok(!!(n1 && n1.target && tree && n1.target.x === tree.x && n1.target.y === tree.y), '목표 = 서버가 고른 나무 + 존 오프셋', JSON.stringify([n1 && n1.target, tree]));
  ok(!!n1 && n1.guide.indexOf(`집터를 잡으려면 나무 ${O.cost.wood}개와 돌 ${O.cost.stone}개가 있어야 합니다. 지금 나무 0개와 돌 0개가 있습니다.`) >= 0, '글 — 무엇이 몇 개 · 지금 몇 개', n1 && n1.guide);
  const a1 = tree ? await arrowTo(tree) : { ok: false };
  ok(a1.ok || (!a1.shown && Math.hypot(tree.x - (await page.evaluate(() => myAbsPredicted.x)), tree.y - (await page.evaluate(() => myAbsPredicted.y))) < 48), '★화살이 보이고 돌림 = 화면에서 그 나무 쪽(바로 곁이면 화살 없음)', JSON.stringify(a1));
  const b1 = await box();
  ok(!!b1.next && b1.next.left >= 0 && b1.next.top >= 0 && b1.next.right <= b1.vw && b1.next.bottom <= b1.vh && !overlap(b1.next, b1.minimap) && !overlap(b1.next, b1.hud), '칸이 화면 안 · 지도 판 · 왼쪽 HUD 와 안 겹친다');
  await snap('own-01-arrive');
  console.log('\nⒷ 재료 → 집터 — 단추를 진짜로 누른다');
  await give({ wood: O.cost.wood });
  const n2 = await waitNext((n) => n.stage === 'gather' && /바위 곁에서/.test(n.guide));
  const rock = { x: O.rock.x + OFF.x, y: O.rock.y + OFF.y };
  ok(!!(n2 && n2.target && n2.target.x === rock.x && n2.target.y === rock.y), '★나무가 차면 목표가 바위로(돌이 모자란다)', JSON.stringify(n2 && n2.target));
  await give({ stone: O.cost.stone });
  const n3 = await waitNext((n) => n.btn === 'claim');
  ok(!!n3 && n3.stage === 'claim' && n3.item === '집터 잡기' && !n3.target && n3.guide.indexOf('[C] 키로 선 자리에 터를 잡으십시오') >= 0, '★다 차면 "집터 잡기" 단추 · C 키 · 화살 없음', n3 && n3.guide);
  const myC = () => page.evaluate(() => { const c = conns.get(primaryZoneId); const me = myPlayerId || myUsername; let n = 0; if (c && c.claims) for (const cl of c.claims.values()) if (cl.ownerPid === me && cl.kind === 'personal') n++; return n; });
  const k0 = await myC(), iv0 = await inv();
  await page.click('#onbNextBtn'); presses.push('단추 집터 잡기');
  let k1 = k0; for (let i = 0; i < 20 && k1 === k0; i++) { await sleep(300); k1 = await myC(); }
  const iv1 = await inv();
  ok(k1 === k0 + 1 && (iv1.wood | 0) === (iv0.wood | 0) - O.cost.wood && (iv1.stone | 0) === (iv0.stone | 0) - O.cost.stone, '★단추 한 번에 집터(서버 claim_added · 미가입 · 영토 밖 도착 지점) · 짐 = 나무 −3 · 돌 −2', `${k0} → ${k1}`);
  const n4 = await waitNext((n) => n.stage === 'build');
  ok(!!n4 && n4.item === '움집 짓기' && n4.guide.indexOf('[Shift B] 에서 움집 터파기를 고르십시오') >= 0, '★칸 — "움집 짓기"', n4 && n4.guide);
  await snap('own-02-build');
  console.log('\nⒸ 움집 터파기 → 마을 줄기');
  await give({}, ['pickaxe']); await sleep(600);
  const me5 = await page.evaluate(() => { const a = window.__getSrvAbs(); const c = conns.get(primaryZoneId); return { x: a.x - ((c.meta && c.meta.worldOffsetX) || 0), y: a.y - ((c.meta && c.meta.worldOffsetY) || 0) }; });
  let hut = false;
  for (const [dx, dy] of [[0, -96], [0, 96], [96, 0], [-96, 0], [0, -160], [160, 0], [-160, 0], [0, 160]]) {
    await page.evaluate(([x, y]) => window.__sendPrimary({ type: 'hut_start', atX: x, atY: y }), [me5.x + dx, me5.y + dy]);
    for (let i = 0; i < 8 && !hut; i++) { await sleep(300); hut = await page.evaluate(() => { const c = conns.get(primaryZoneId); const me = myPlayerId || myUsername; for (const b of c.buildings.values()) if (b.type === 'hut_site' && ((b.data && b.data.owner) || b.ownerId) === me) return true; return false; }); }
    if (hut) break;
  }
  pre(hut, '움집터가 섰다(서버 building_added · 내 것)');
  const n5 = await waitNext((n) => n.stage !== 'build');
  ok(!!n5 && n5.stage === 'enter' && !!V && n5.place.indexOf(V.name) === 0, '★칸이 마을 줄기로 — "마을로 들어가기"', JSON.stringify(n5 && [n5.stage, n5.item, n5.place]));
  console.log('\nⒹ 손잡이 — 걷으면 숨고 되돌리면 선다');
  await page.evaluate(() => { uiCfg.nextStep = false; }); await sleep(500);
  const hid = await page.evaluate(() => { const el = document.getElementById('onbNext'); return !el || el.classList.contains('hidden'); });
  await page.evaluate(() => { uiCfg.nextStep = true; }); await sleep(500);
  const back = await page.evaluate(() => { const el = document.getElementById('onbNext'); return !!el && !el.classList.contains('hidden'); });
  ok(hid && back, '`uiCfg.nextStep` 을 걷으면 칸이 숨고 · 되돌리면 다시 선다', JSON.stringify([hid, back]));
  console.log('\nⒺ 첫 의뢰 — 받아들임만(갚음 0 · 빈터 0)');
  await tp(V.cx * 32 + 16, V.cy * 32 + 16);
  for (let i = 0; i < 20 && (await page.evaluate(() => window.__evNearVid)) !== V.vid; i++) await sleep(500);
  const OnbSrv = require(path.join(ROOT, 'server', 'onboarding'));
  const s0 = await onbS();
  pre(!!s0 && !s0.firstDone && (s0.contrib | 0) === 0 && !s0.lotOk, '의뢰 전 — 받아들임 0 · 빈터 없음', JSON.stringify(s0 && [s0.contrib, s0.lotOk]));
  let st5 = s0, diff = {};
  for (let round = 0; round < 5 && !(st5 && st5.firstDone); round++) {
    const row = await frozenRow(page, V.vid), it = row && row.give[0];
    if (!it) continue;
    await give({ [it]: Math.max(1, Math.ceil(row.remain)) }); await sleep(900);
    const ivA = await inv(), c0 = ((await onbS()) || {}).contrib | 0;
    await page.keyboard.down('Shift'); await page.keyboard.press('KeyN'); await page.keyboard.up('Shift'); presses.push('Shift N');
    for (let i = 0; i < 12; i++) { await sleep(300); st5 = await onbS(); if (st5 && (st5.contrib | 0) > c0) break; }
    if (!(st5 && (st5.contrib | 0) > c0)) { await page.evaluate((v) => window.__sendPrimary({ type: 'village_deliver', vid: v }), V.vid); for (let i = 0; i < 12; i++) { await sleep(300); st5 = await onbS(); if (st5 && (st5.contrib | 0) > c0) break; } }
    const ivB = await inv();
    diff = {}; for (const k of new Set([...Object.keys(ivA), ...Object.keys(ivB)])) { const d = (ivB[k] || 0) - (ivA[k] || 0); if (Math.abs(d) > 1e-9) diff[k] = d; }
  }
  pre(!!st5 && st5.firstDone, '시작 마을 의뢰 하나를 다 채웠다(서버)', JSON.stringify(st5 && { c: st5.contrib }));
  ok(!!st5 && (st5.contrib | 0) === 1 && st5.lotOk === false, '★받아들임 +1 · 빈터 선물 0(종전은 첫 의뢰에 빈터)', JSON.stringify(st5 && [st5.contrib, st5.lotOk]));
  ok(Object.keys(diff).length >= 1 && Object.values(diff).every((d) => d < 0), '★짐 변화 = 낸 것만(늘어난 칸 0 = 갚음 0)', JSON.stringify(diff));
  const g5 = await page.evaluate(() => window.__onbGreet || null);
  ok(!!g5 && g5.lines[0] === OnbSrv.T1341_THANKS && g5.lines.indexOf(OnbSrv.T1086_JOIN_LINE) >= 0 && g5.lines.indexOf(OnbSrv.T1086_LOT_LINE) < 0 && !g5.lines.some((l) => /밥/.test(l)),
    '★촌장 한 통 — 고맙다 · 권함(서버 정본 문장) · 빈터 · 밥 0', JSON.stringify(g5 && g5.lines));
  console.log('\nⒻ 마을 가입 → 받아들임 칸');
  const n6 = await waitNext((n) => n.stage === 'join');
  ok(!!n6 && n6.btn === 'join', '★칸이 "마을 가입" · 단추', JSON.stringify(n6 && [n6.stage, n6.btn]));
  await page.click('#onbNextBtn'); presses.push('단추 마을 가입');
  let j6 = null; for (let i = 0; i < 30; i++) { await sleep(300); j6 = await page.evaluate(() => window.__onbGreet || null); if (j6 && j6.kind === 'joined') break; }
  ok(!!j6 && j6.kind === 'joined' && j6.lines[0] === '오늘부터 자네는 우리 마을 사람일세.' && j6.lines[1] === `부탁을 ${((O && O.need) | 0) - 1}건 더 채우면 우리 마을 영토 안에도 터를 잡게 해 줌세.` && j6.lines.length === 2,
    '★받아들인 말 — "오늘부터 …" + 다음에 열리는 것(빈터 줄 0)', JSON.stringify(j6 && j6.lines));
  const n7 = await waitNext((n) => n.stage === 'more');
  const need = (O && O.need) | 0;
  ok(!!n7 && n7.item === '마을 부탁 들어주기' && n7.guide.indexOf(`받아들임 1. 부탁을 ${need - 1}건 더 채우면 구성원으로 인정되어 영토 안에도 집터를 잡을 수 있습니다.`) >= 0 && !/빈터/.test(n7.guide),
    '★칸 — "받아들임 n" · 다음에 열리는 것 · 빈터 말 0', n7 && n7.guide);
  await snap('own-03-more');
  console.log('\nⒼ 누른 곳 · 오류');
  ok(presses[0] === '단추 집터 잡기' && presses[presses.length - 1] === '단추 마을 가입' && presses.slice(1, -1).every((x) => x === 'Shift N'), '누른 곳 — 집터 단추 → 납품(Shift N) → 가입 단추', presses.join(' → '));
  ok(errs.length === 0, '페이지 오류 0', JSON.stringify(errs.slice(0, 3)));
}
// ── ★★[T2466] 날을 얼리고 부탁을 읽는 자(e2e-onboarding 의 T2307 꼴) ────────────────────────────────────────────────────────────
//   하루가 0.5초라 부탁은 재는 사이에도 서고 거둬진다. 종전엔 ⓐ ② ③ 을 흐르는 날에 재서, 인사("급한 일이 없네") 뒤에 부탁이 서면 칸이 부탁 칸으로
//   바뀌었고(제품은 옳다 — T2414) ⓑ ⑤ 는 흐르는 날에 본 부탁을 그 뒤에 얼려, 그 틈에 거둬지면 다섯 바퀴를 다 빈 판으로 버렸다.
//   ⇒ 얼림 답을 본 뒤에 읽는다 · 게시판은 이번 물음의 답만 읽는다. 종전 = `T2466_OLD=1`.
const OLD = process.env.T2466_OLD === '1', LATE = process.env.T2466_LATE === '1';
async function setFreeze(page, on) {
  const tg = await NM.mark(page);
  await page.evaluate((o) => window.__sendPrimary({ type: '__e2e_day_freeze', on: o }), !!on);
  await NM.waitLine(page, tg, on ? /게임일 정지/ : /게임일 재개/, { capMs: 15000 });
}
//   게시판 물음은 하루 마감 창이면 마감이 끝난 뒤에 답이 온다(존의 줄 세우기) — 답(판 · 거리 거절)이 오면 도는 마감이 없다
async function freshBoard(page, vid) {
  const tg = await NM.mark(page);
  await page.evaluate((v) => { window.__evLastBoard = null; window.__sendPrimary({ type: 'village_board', vid: v }); }, vid);
  for (const t0 = Date.now(); Date.now() - t0 < 60000; await sleep(100)) {
    const b = await page.evaluate(() => window.__evLastBoard || null);
    if (b) return b;
    if ((await NM.since(page, tg)).some((t) => /너무 멉니다|장부가 없습니다|그런 마을이 없습니다/.test(t))) return null;
  }
  return null;
}
async function shortOnce(page, vid, K) {
  const tg = await NM.mark(page);
  await page.evaluate(([v, sk]) => window.__sendPrimary({ type: '__e2e_village_short', vid: v, skip: sk }), [vid, K.skip.slice()]);
  const nl = (await NM.waitLine(page, tg, /\(문턱 |소비 품목이 없다|그런 마을/, { capMs: 5000 })).list.filter((t) => /\(문턱 /.test(t)).slice(-1)[0] || '';
  const m = /\s(\S+) [-\d.]+→[-\d.]+ \(문턱/.exec(nl), it = m ? m[1] : null;
  if (it && it === K.last) K.same++; else { K.last = it; K.same = 1; }
  if (it && K.same >= 2 && !K.skip.includes(it)) { K.skip.push(it); K.last = null; K.same = 0; }
}
//   낼 수 있는 부탁 한 줄 — **얼린 뒤에 읽은 판**에서. 돌려줄 때 날은 얼어 있다
async function frozenRow(page, vid) {
  const K = { skip: [], last: null, same: 0 }; let seen = null;
  for (let k = 0; k < 40; k++) {
    await setFreeze(page, true);
    const b = await freshBoard(page, vid); seen = b && b.rows;
    const row = (seen || []).find((r) => (r.give || [])[0] && r.remain > 0);
    if (row) return row;
    if (k % 2 === 0) await shortOnce(page, vid, K);
    await setFreeze(page, false); await sleep(250);
  }
  console.log(`  · [상황] 낼 수 있는 부탁이 안 섰다 — 마지막 판 ${JSON.stringify((seen || []).map((r) => [r.item, r.remain, r.give]))}`);
  return null;
}
const overlap = (a, b) => !!(a && b && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0);

(async () => {
  console.log('\n=== 「지금 할 일」 칸 — 새 게스트의 첫 걸음 · 첫 의뢰 뒤 가입 · 터 잡기 (실클라 하나 · T1064 · T1086) ===');
  const cen = boot('central', 'central.js', { PORT: String(CPORT), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  const cu = FB.waitUp(cen, /central server up on/, { name: 'central' });
  const zon = boot('zone', 'zone.js', { PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: `http://localhost:${CPORT}`,
    ENABLE_VILLAGES: '1', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', ENABLE_WILDLIFE: '0',
    // ★[T1086] 첫 의뢰를 실제로 채운다 — 의뢰를 세우는 픽스처(`E2E_GIVE` · `e2e-onboarding` 과 같은 꼴) · 마을 4곳 · 하루 0.5초(의뢰가 빨리 선다)
    VILLAGE_MAX: '4', VILLAGE_DAY_MS: LATE ? '30000' : '500', E2E_GIVE: '1',
    // ★[T1204] 이 하네스는 화살 판(종전 · `T1204_NOW_WORDS=0`)을 잰다 — 켬 기본(글로 방위 · 걸음)은 `e2e-t1204-now-words` 가 잰다(단언 무변)
    T1204_NOW_WORDS: '0',
    T1341_OWN_HOUSE: OWN ? '1' : '' });   // ★[T1353] 손잡이는 하네스가 정한다(끔 판에 밖 env 가 새지 않게)
  const zu = FB.waitUp(zon, /zone server up on/, { name: 'zone', capMs: 300000 });
  const c0 = await cu; ok(c0.ok, 'central 기동', c0.ok ? `${c0.ms}ms` : c0.why);
  const z0 = await zu; ok(z0.ok, 'zone 기동');
  await sleep(6000);
  const browser = await require('./e2e-browser').launch({ headless: !HEADED });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e && e.message || e).slice(0, 160)));
  const snap = async (n) => { try { await page.screenshot({ path: path.join(SHOTS, n + '.png') }); } catch (e) {} };
  const nx = () => page.evaluate(() => (window.__t1064Next ? window.__t1064Next() : null));
  //   ★[T2294] 칸 자리는 HUD 틱(100ms)마다 지도 판 · 무들 칩 · 게시판 판 상자로 다시 놓이고, 단계가 바뀐 틱엔 앞 내용의 높이로 놓인다(단추가 붙은 「마을 가입」 칸이 한 틱 동안 화면 720 을 넘음 — land1161 10판에 1).
  //     재는 쪽이 그 틈을 잡지 않게 — 칸 · 단추 · 지도 판 상자가 250ms 사이 두 번 같을 때(HUD 틱 둘 넘게 굳음)의 상자를 쓴다(3초 상한 · 못 굳으면 마지막 것). 단언은 그대로.
  const box = async () => { const K = (b) => JSON.stringify([b.next, b.btn, b.minimap, b.notice, b.hud, b.vw, b.vh]); let a = await box0();
    for (let i = 0; i < 12; i++) { await sleep(250); const b = await box0(); if (K(a) === K(b)) return b; a = b; } return a; };
  const box0 = () => page.evaluate(() => {
    const R = (id) => { const el = document.getElementById(id); if (!el) return null; const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return null; const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, w: r.width, h: r.height }; };
    const it = document.getElementById('onbNextItem'), ar = document.getElementById('onbNextArrow');
    return { next: R('onbNext'), minimap: R('minimap'), notice: R('notice'), hud: R('hud'), btn: R('onbNextBtn'), vw: innerWidth, vh: innerHeight,
      itemFs: it ? parseFloat(getComputedStyle(it).fontSize) : null, guideFs: (() => { const g = document.getElementById('onbNextGuide'); return g ? parseFloat(getComputedStyle(g).fontSize) : null; })(),
      arrowShown: !!(ar && !ar.classList.contains('hidden') && ar.firstChild), arrowXf: ar ? ar.style.transform : '',
      text: (document.getElementById('onbNext') || {}).textContent || '' };
  });
  await page.goto(`http://localhost:${CPORT}/`, { waitUntil: 'domcontentloaded' });
  let info = null;
  for (let i = 0; i < 80 && !info; i++) { info = await page.evaluate(() => (window.__onbInfo ? window.__onbInfo() : null)); if (!info) await sleep(700); }
  pre(!!(info && info.villages && info.villages.length && info.recommend != null), '시작 화면이 마을 목록 · 추천을 받았다', info ? `${info.villages.length}곳 · 추천 ${info.recommend}` : '없음');
  const V = info ? info.villages.find((v) => v.vid === info.recommend) : null;
  await page.evaluate(() => window.__onbAny());
  let inWorld = false;
  for (let i = 0; i < 240 && !inWorld; i++) { inWorld = await page.evaluate(() => !!(window.__getSrvAbs && window.__getSrvAbs())); if (!inWorld) await sleep(500); }
  ok(inWorld, '존 입장(서버 권위 좌표)');
  const OFF = await page.evaluate(() => { const c = conns.get(primaryZoneId); return { x: (c && c.meta && c.meta.worldOffsetX) || 0, y: (c && c.meta && c.meta.worldOffsetY) || 0 }; });
  if (OWN) { await ownFlow({ page, V, OFF, nx, box, snap, errs }); console.log(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===`); await browser.close(); shutdown(); process.exit(fail ? 1 : 0); }

  // ── ① 도착 ─────────────────────────────────────────────────────────────────────
  console.log('\n① 도착 — 마을 앞');
  let n1 = null;
  for (let i = 0; i < 40 && !(n1 && n1.stage); i++) { n1 = await nx(); if (!(n1 && n1.stage)) await sleep(400); }
  const knob = await page.evaluate(() => (typeof uiCfg !== 'undefined' && uiCfg) ? uiCfg.nextStep : undefined);
  ok(knob === true, '★welcome 손잡이 — `uiCfg.nextStep` 이 켜져 왔다(T1064_NEXT_STEP 켬 기본 후보)', String(knob));
  ok(!!n1 && n1.stage === 'enter' && n1.item === '마을로 들어가기', '★칸이 선다 — "마을로 들어가기"', JSON.stringify(n1 && [n1.stage, n1.item]));
  ok(!!(n1 && V && n1.place.indexOf(V.name) === 0), `자리 — 고른 마을 이름(${V && V.name})`, n1 && n1.place);
  const want = V ? { x: OFF.x + V.cx * 32 + 16, y: OFF.y + V.cy * 32 + 16 } : null;   // ★서버 /startinfo 의 마을 칸 → 절대(셀 32 · 칸 가운데) — 클라 함수와 따로 세운다
  ok(!!(n1 && n1.target && want && Math.abs(n1.target.x - want.x) <= 1 && Math.abs(n1.target.y - want.y) <= 1), '★목표 = 시작 화면이 준 그 마을의 중심(서버 값 · 따로 셈)', JSON.stringify([n1 && n1.target, want]));
  const b1 = await box();
  const ang = await page.evaluate((t) => { const me = myAbsPredicted, a = window.__w2s(t.x, t.y), b = window.__w2s(me.x, me.y); return Math.atan2(a.py - b.py, a.px - b.px); }, want || { x: 0, y: 0 });
  const xf = /rotate\((-?[\d.]+)rad\)/.exec(b1.arrowXf || '');
  ok(b1.arrowShown && xf && Math.abs(+xf[1] - ang) < 0.05, '★화살이 보이고 돌림 = 화면에서 그 마을 쪽', `${xf ? xf[1] : '-'} vs ${ang.toFixed(3)}`);
  ok(!!b1.next && b1.next.left >= 0 && b1.next.top >= 0 && b1.next.right <= b1.vw && b1.next.bottom <= b1.vh, '칸이 화면 안에 있다', JSON.stringify(b1.next));
  ok(!!b1.next && !overlap(b1.next, b1.minimap) && !overlap(b1.next, b1.hud) && !overlap(b1.next, b1.notice), '칸이 지도 판 · 왼쪽 HUD · 알림 판과 안 겹친다',
    JSON.stringify({ n: b1.next && [Math.round(b1.next.left), Math.round(b1.next.top), Math.round(b1.next.right), Math.round(b1.next.bottom)], m: b1.minimap && Math.round(b1.minimap.bottom) }));
  ok(b1.itemFs >= 13 && b1.guideFs >= 12, '글자 크기 — 할 일 13px 이상 · 설명 12px 이상', `${b1.itemFs} · ${b1.guideFs}`);
  await snap('next-01-arrive');

  // ── ② 마을 안 ─────────────────────────────────────────────────────────────────
  console.log('\n② 마을 안 — 게이트에 들면 촌장 첫 인사가 오고 칸이 넘어간다');
  //   ★[T2466] 인사 앞에서 날을 얼리고 도는 마감이 끝난 것까지 본다 — 인사가 말한 판(부탁 있음 · 없음)이 ③ 까지 그대로다
  if (V && !OLD) { await setFreeze(page, true); await freshBoard(page, V.vid); }
  if (V) await page.evaluate(([x, y]) => window.__sendPrimary({ type: 'teleport_debug', x, y }), [V.cx * 32 + 16, V.cy * 32 + 16]);
  let g = null, near = null;
  for (let i = 0; i < 60 && !(g && g.kind === 'greet'); i++) {
    await sleep(500);
    g = await page.evaluate(() => window.__onbGreet || null);
    near = await page.evaluate(() => window.__evNearVid);
  }
  pre(!!(g && g.kind === 'greet') && V && near === V.vid, '그 마을 게이트 안 · 촌장 첫 인사 한 통이 왔다(서버)', JSON.stringify(g && g.lines && g.lines.slice(0, 2)));
  //   미끼(`T2466_LATE=1`) — 하루를 30초로 늘려 인사는 빈 판으로 듣고, 재기 앞에서 마감 하나가 지날 만큼(최대 45초) 부탁이 서기를 기다린다: 흐르는 날(`T2466_OLD=1`)이면
  //     부탁이 서 칸이 바뀌고 ② ③ 이 빨갛다 · 얼린 날이면 안 선다. ③ 까지만 돈다.
  if (LATE && V) { const t0 = Date.now(); let b = null; while (Date.now() - t0 < 45000 && !(b && b.rows && b.rows.length)) { b = await freshBoard(page, V.vid); await sleep(500); } console.log(`  · [미끼] 인사 뒤 부탁 ${b && b.rows ? b.rows.length : '-'}줄 · ${Date.now() - t0} ms`); await sleep(2500); }
  await sleep(600);
  const n2 = await nx();
  const q = await page.evaluate(() => (window.__onbGet ? window.__onbGet().quest : null));
  const hasQ = !!(g && g.lines && g.lines.length >= 3 && q);
  //   ★[T2138] 빈 판(급한 일 없음)이면 칸은 불 하나를 피우는 걸음(`fireStep` — 덤불 · 바위 · 나무 쪽 목표가 설 수 있다 · 화살 대신 글 T1204) — 종전 "쉬어 가기"는 도구 문 표가 없는 판에서만
  //   ★[T2362] 부탁이 있는 판은 T2188 · T2195 부터 칸이 "부탁받은 물건을 얻는 걸음"이다 — 약초 · 나무 · 돌 쪽 화살, 도구가 먼저면 도구 칸. 부탁은 어느 날 서느냐에 달려 크로미움 판은 늘 빈 판이었고, 이 하네스의 부탁 갈래는
  //     옛 칸(화살 = 마을 · 칸 이름 = 품목)을 기대한 채 남아 있었다(웹킷 두 판 빨강의 뿌리 · 엔진 탓이 아님). 걸음이 서면 걸음을, 안 서면 종전 그대로 잰다.
  const askTxt = (n) => String((n && n.guide) || '');
  const isStep = (n) => askTxt(n).indexOf(`${V.name} 마을 부탁입니다. `) === 0 && /\d+개를 구해 오면 됩니다/.test(askTxt(n));   // 창구(`__t1064Next`)는 글 · 목표만 준다
  ok(!!n2 && (hasQ ? (n2.stage === 'quest' || isStep(n2)) : n2.fireStep === true), `★칸이 인사 한 통대로 넘어갔다 — ${hasQ ? '의뢰' : '빈 판(불 걸음 · T2138)'}`, JSON.stringify(n2 && [n2.stage, n2.item]));
  { const sh = (await box()).arrowShown; ok(!!n2 && (hasQ && !isStep(n2) ? (!n2.target && !sh) : (!!n2.target === !!sh)), '게이트 안 — 의뢰면 화살이 숨는다(닿았다) · 빈 판이면 불 걸음(부탁 걸음도) 목표가 있을 때만 화살', JSON.stringify([n2 && !!n2.target, sh])); }
  ok(!!(n2 && V) && n2.place === `${V.name} 마을 안`, '자리 — "마을 안"', n2 && n2.place);
  if (hasQ && isStep(n2)) ok(true, `의뢰 — 칸이 이 마을 부탁과 그 물건을 얻는 걸음을 말한다(T2188)`, `${n2.item} · ${askTxt(n2).slice(0, 80)}`);
  else if (hasQ) {
    const name = n2.item.replace(/ \d+개 구해 오기$/, '');
    ok(n2.item.endsWith(`${q.remain}개 구해 오기`) && g.lines[1].indexOf(name) >= 0, '의뢰 — 남은 양(서버 remain) · 품목 이름이 촌장 말 속 그 이름', `${n2.item} · ${g.lines[1]}`);
  } else {
    ok(!!n2 && n2.fireStep === true && String(n2.guide || '').indexOf('모닥불에 ') >= 0, '빈 판 — 칸이 모닥불 값과 그 첫 걸음을 말한다(T2138 · 촌장 말 "모닥불 곁에서 쉬게" 는 말풍선에 그대로)', n2 && JSON.stringify(n2.guide).slice(0, 80));
  }
  await snap('next-02-village');

  // ── ③ 다시 어귀 ───────────────────────────────────────────────────────────────
  console.log('\n③ 다시 어귀 — 도착 지점으로');
  if (V && V.arrive) await page.evaluate(([x, y]) => window.__sendPrimary({ type: 'teleport_debug', x, y }), [V.arrive.x, V.arrive.y]);
  let n3 = null;
  for (let i = 0; i < 30; i++) { await sleep(500); n3 = await nx(); if (n3 && n3.place && !/마을 안$/.test(n3.place)) break; }
  ok(!!(n3 && V) && (n3.place === `${V.name} 나루터` || n3.place === `${V.name} 어귀`), '자리 — 도착 둘레(서버 빈터 반경)면 나루터 · 어귀', n3 && n3.place);
  if (hasQ && isStep(n3)) {
    const b3 = await box(); n3 = await nx(); const t = n3 && n3.target;
    const a3 = t ? await page.evaluate((q) => { const me = myAbsPredicted, a = window.__w2s(q.x, q.y), c = window.__w2s(me.x, me.y); return Math.atan2(a.py - c.py, a.px - c.px); }, t) : null;
    const x3 = /rotate\((-?[\d.]+)rad\)/.exec(b3.arrowXf || '');
    ok(isStep(n3) && (t ? (b3.arrowShown && !!x3 && Math.abs(+x3[1] - a3) < 0.05) : !b3.arrowShown), '의뢰 — 마을 밖에서도 부탁 걸음 · 화살 돌림이 그 걸음의 목표 쪽(목표가 없으면 화살도 없음 · T2188)', JSON.stringify([n3 && n3.item, t, x3 && x3[1], a3 && +a3.toFixed(3)]));
  } else if (hasQ) ok(!!(n3 && n3.target) && (await box()).arrowShown && Math.abs(n3.target.x - want.x) <= 1, '의뢰 — 마을 밖이면 화살이 다시 그 마을(납품할 곳) 쪽', JSON.stringify(n3 && n3.target));
  else { const sh = (await box()).arrowShown; ok(!!n3 && n3.fireStep === true && (!!n3.target === !!sh), '빈 판 — 어귀에서도 불 걸음(T2138) · 목표가 있을 때만 화살', JSON.stringify([n3 && n3.item, n3 && !!n3.target, sh])); }

  if (LATE) { console.log(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===`); await browser.close(); shutdown(); process.exit(fail ? 1 : 0); }
  // ── ④ 손잡이 ──────────────────────────────────────────────────────────────────
  console.log('\n④ 손잡이 — 걷으면 숨고 되돌리면 선다');
  await page.evaluate(() => { uiCfg.nextStep = false; });
  await sleep(500);
  const hid = await page.evaluate(() => { const el = document.getElementById('onbNext'); return !el || el.classList.contains('hidden'); });
  await page.evaluate(() => { uiCfg.nextStep = true; });
  await sleep(500);
  const back = await page.evaluate(() => { const el = document.getElementById('onbNext'); return !!el && !el.classList.contains('hidden'); });
  ok(hid && back, '★`uiCfg.nextStep` 을 걷으면(옛 welcome) 칸이 숨고 · 되돌리면 다시 선다', JSON.stringify([hid, back]));


  // ══ ★[T1086] 첫 의뢰 뒤 바로 — 마을 가입 · 사유지 터 잡기 ═══════════════════════════════════════════════
  const OnbSrv = require(path.join(ROOT, 'server', 'onboarding'));   // 촌장 말 두 줄 — 서버 정본 문장(하네스가 다시 적지 않는다)
  const JOIN_LINE = OnbSrv.T1086_JOIN_LINE, LOT_LINE = OnbSrv.T1086_LOT_LINE;
  const tp = (x, y) => page.evaluate(([a, b]) => window.__sendPrimary({ type: 'teleport_debug', x: a, y: b }), [x, y]);
  const onbS = () => page.evaluate(() => window.__onbState || null);
  const waitNext = async (pred, ms) => { let n = null; for (let i = 0; i < (ms || 15000) / 300; i++) { n = await nx(); if (n && pred(n)) return n; await sleep(300); } return n; };
  const presses = [];   // 누른 곳(⑧ 표) — 실제로 누른 것만 적는다
  //   의뢰를 세운다 — 위 `frozenRow`(픽스처 부족 · 날 흐름 · 한 품목에 매달리면 다음 품목 · ★[T2466] 얼린 뒤에 읽은 판에만 낸다)

  // ── ⑤ 첫 의뢰 ─────────────────────────────────────────────────────────────────
  console.log('\n⑤ 첫 의뢰 — 시작 마을 의뢰 하나를 다 채우면 빈터 + 마을 사람 권함(T1086)');
  const FJ = await page.evaluate(() => (typeof uiCfg !== 'undefined' && uiCfg && uiCfg.firstJoin) || null);
  ok(!!(FJ && FJ.cost && FJ.cost.wood > 0), '★welcome 손잡이 — `uiCfg.firstJoin`(T1086_FIRST_JOIN 켬 기본 후보) · 터 값은 서버가 실었다', JSON.stringify(FJ));
  const s0 = await onbS();
  pre(!!s0 && !s0.lotOk && !s0.firstDone && (s0.contrib | 0) === 0, '의뢰 전 — 빈터 권리 없음 · 첫 납품 없음(아래가 자명 통과가 아니다)', JSON.stringify(s0 && [s0.lotOk, s0.contrib]));
  if (V) { await tp(V.cx * 32 + 16, V.cy * 32 + 16); for (let i = 0; i < 20 && (await page.evaluate(() => window.__evNearVid)) !== V.vid; i++) await sleep(500); }
  let st5 = s0, viaKey = 0, viaMsg = 0;
  for (let round = 0; round < 5 && !(st5 && st5.firstDone); round++) {
    const row = await frozenRow(page, V.vid);
    const give = row && row.give[0];
    if (!give) continue;
    await page.evaluate(([it, n]) => window.__sendPrimary({ type: '__e2e_give', items: { [it]: n } }), [give, Math.max(1, Math.ceil(row.remain)) + 3]);
    await sleep(900);
    const c0 = ((await onbS()) || {}).contrib | 0;
    //   ★진짜 키 — Shift 를 누른 채 N(클라가 서버에 고르게 한다 · 품목을 안 보낸다)
    await page.keyboard.down('Shift'); await page.keyboard.press('KeyN'); await page.keyboard.up('Shift');
    presses.push('Shift N');
    for (let i = 0; i < 12; i++) { await sleep(300); st5 = await onbS(); if (st5 && (st5.contrib | 0) > c0) break; }
    if (st5 && (st5.contrib | 0) > c0) viaKey++;
    else {   // 키가 안 닿는 판(브라우저 어댑터)이면 같은 메시지를 직접 — 판정은 서버가 돌려준 것으로만
      await page.evaluate((v) => window.__sendPrimary({ type: 'village_deliver', vid: v }), V.vid);
      viaMsg++;
      for (let i = 0; i < 12; i++) { await sleep(300); st5 = await onbS(); if (st5 && (st5.contrib | 0) > c0) break; }
    }
  }
  pre(!!st5 && st5.firstDone && (st5.contrib | 0) >= 1, '시작 마을 의뢰 하나를 다 채웠다(서버 계량기)', JSON.stringify(st5 && { contrib: st5.contrib, key: viaKey, msg: viaMsg }));
  ok(!!st5 && st5.lotOk === true && (st5.contrib | 0) === 1, '★빈터 권리가 첫 의뢰에 섰다(종전 의뢰 3건)', JSON.stringify(st5 && [st5.lotOk, st5.contrib, st5.need]));
  const g5 = await page.evaluate(() => window.__onbGreet || null);
  ok(!!g5 && (g5.kind === 'hook' || g5.kind === 'offer') && g5.lines.indexOf(JOIN_LINE) >= 0 && g5.lines.indexOf(LOT_LINE) >= 0,
    '★촌장 한 통 — 권함 · 빈터 줄(하게체 · 서버 정본 문장 그대로)', JSON.stringify(g5 && [g5.kind, g5.lines]));
  ok(!!g5 && (g5.kind !== 'hook' || g5.lines[0] === '잘했네. 오늘은 밥이라도 들게.'), '훅이면 첫 줄은 종전 그대로(밥)', g5 && g5.lines[0]);

  // ── ⑥ 마을 가입 ───────────────────────────────────────────────────────────────
  console.log('\n⑥ 마을 가입 — 칸의 단추를 실제로 누른다');
  const n6 = await waitNext((n) => n.stage === 'join');
  ok(!!n6 && n6.stage === 'join' && n6.item === '마을 가입' && n6.btn === 'join' && !n6.target, '★칸이 "마을 가입" · 단추 · 화살 없음', JSON.stringify(n6 && [n6.stage, n6.item, n6.btn]));
  const b6 = await box();
  ok(!!b6.btn && b6.btn.left >= 0 && b6.btn.right <= b6.vw && b6.btn.bottom <= b6.vh && !overlap(b6.btn, b6.minimap) && /마을 가입/.test(b6.text),
    '단추가 화면 안 · 지도 판과 안 겹친다 · 이름 "마을 가입"', JSON.stringify(b6.btn && [Math.round(b6.btn.left), Math.round(b6.btn.top), Math.round(b6.btn.w), Math.round(b6.btn.h)]));
  await snap('next-05-join');
  await page.evaluate(() => { window.__notices = []; });
  await page.click('#onbNextBtn');
  presses.push('단추 마을 가입');
  let j6 = null;
  for (let i = 0; i < 30; i++) { await sleep(300); j6 = await page.evaluate(() => window.__onbGreet || null); if (j6 && j6.kind === 'joined') break; }
  const nt6 = await page.evaluate(() => (window.__notices || []).slice());
  ok(!!j6 && j6.kind === 'joined' && j6.lines[0] === '오늘부터 자네는 우리 마을 사람일세.' && j6.lines.indexOf(LOT_LINE) === 1 && nt6.some((t) => /오늘부터 자네는 우리 마을 사람일세/.test(t)),
    '★단추 한 번에 마을 사람 — 받아들인 말(종전 수락 말 그 문장) + 빈터 줄 · 알림', JSON.stringify(j6 && j6.lines));
  //   서버 소속 문으로 따로 잰다 — 마을 사람이면 `/소속` 이 형편을 되읊는다("… 사람이 된 지 …" · 옛 "… 사람 — N일째")
  await page.evaluate(() => { window.__notices = []; window.__sendPrimary({ type: 'chat', text: '/소속' }); });
  let mline = '';
  for (let i = 0; i < 15 && !mline; i++) { await sleep(300); mline = (await page.evaluate(() => (window.__notices || []).slice())).find((t) => /사람 —|사람이 된 지/.test(t)) || ''; }
  ok(!!V && mline.indexOf(V.name) >= 0, '서버 소속 문 — 그 마을 사람이다(형편 되읊기)', mline.slice(0, 60));
  //   ★[T2195 · PM 결정] 터 값이 모자라면 칸은 빈터 쪽이 아니라 모자란 것을 얻는 사다리(부탁 칸과 한 벌)다 — 다 있으면 종전대로 빈터 쪽.
  const inv6 = await page.evaluate(() => (window.__getInv && window.__getInv()) || {});
  const lack6 = (inv6.wood | 0) < FJ.cost.wood || (inv6.stone | 0) < FJ.cost.stone;
  const n7 = await waitNext((n) => !!n.claimStep);
  const lotAbs = V && V.arrive ? { x: OFF.x + V.arrive.x, y: OFF.y + V.arrive.y } : null;   // ★빈터 중심 = 시작 화면이 준 도착 지점(서버 `vacantZoneOf` · 따로 셈)
  if (lack6) ok(!!n7 && n7.claimStep && !n7.btn && n7.guide.indexOf(`터를 잡으려면 나무 ${FJ.cost.wood}개와 돌 ${FJ.cost.stone}개가 있어야 합니다.`) >= 0 && n7.guide.indexOf(`지금 나무 ${inv6.wood | 0}개와 돌 ${inv6.stone | 0}개가 있습니다.`) >= 0,
    '★[T2195] 가입 뒤 터 값이 모자람 — 칸이 터 값 사다리(무엇이 몇 개 · 지금 몇 개 · 얻는 걸음)', n7 && n7.guide);
  else ok(!!n7 && n7.stage === 'claim' && n7.item === '사유지 터 잡기' && !!n7.target && !!lotAbs && Math.abs(n7.target.x - lotAbs.x) <= 1 && Math.abs(n7.target.y - lotAbs.y) <= 1,
    '★칸이 "사유지 터 잡기" · 목표 = 도착 지점(빈터 중심 · 서버 값 따로 셈)', JSON.stringify([n7 && n7.target, lotAbs]));
  ok((await box()).arrowShown, '빈터 밖 — 화살이 그 쪽을 가리킨다');
  await snap('next-06-claim-far');

  // ── ⑦ 사유지 터 잡기 ───────────────────────────────────────────────────────────
  console.log('\n⑦ 사유지 터 잡기 — 빈터 안 · 재료 · 단추');
  //   ★[T1291] 상황을 픽스처가 세운다 — "첫 도착은 빈손 · 의뢰에 낸 나머지뿐"은 의뢰 품목이 무엇이냐에 달렸다: 시작 마을 의뢰가
  //     "나무 1개를 가져오면 돌 35개로 갚습니다" 같은 판이면 갚은 돌(35) + 낸 나머지 나무(3)가 터 값(나무 3 · 돌 2)을 이미 넘는다 ⇒ 아래 `pre` 가 깨지고
  //     ⑦ 판정 셋이 덩달아 빨갛다(야간 11-11 · T1291 전수 · 단독 판마다 품목이 갈려 "흔들림"으로 보였다). 플레이어 손(`drop_item`)으로 터 값 밑까지 내려놓는다
  //     — 판정은 그대로(모자람 → 안내 · 단추 없음 → 받으면 단추).
  {
    const inv7 = await page.evaluate(() => (window.__getInv && window.__getInv()) || {});
    for (const k of ['wood', 'stone']) {
      const over = (inv7[k] | 0) - (FJ.cost[k] - 1);
      if (over > 0 && FJ.cost[k] > 0) { await page.evaluate(([it, n]) => window.__sendPrimary({ type: 'drop_item', item: it, amount: n }), [k, over]); await sleep(400); }
    }
    //   ★[T2466] 내려놓은 것이 짐에 닿은 뒤에 재고(종전 400ms 고정), 칸 글은 **그 짐 수를 말할 때까지** 기다린다 — 종전엔 앞 짐("지금 나무 3개")으로 그려진 글을 잡았다
    for (let i = 0; i < 75; i++) { const v = await page.evaluate(() => (window.__getInv && window.__getInv()) || {}); if (['wood', 'stone'].every((k) => !(FJ.cost[k] > 0) || (v[k] | 0) < FJ.cost[k])) break; await sleep(200); }
  }
  if (V && V.arrive) await tp(V.arrive.x, V.arrive.y);
  const inv8w = await page.evaluate(() => (window.__getInv && window.__getInv()) || {});
  const n8 = await waitNext((n) => !!n.claimStep && n.guide.indexOf('터를 잡으려면') >= 0 && n.guide.indexOf(`지금 나무 ${inv8w.wood | 0}개와 돌 ${inv8w.stone | 0}개`) >= 0);   // ★[T2195] 모자라면 빈터 안이어도 사다리(목표 = 얻을 자연물 · 없으면 null)
  const inv8 = await page.evaluate(() => (window.__getInv && window.__getInv()) || {});
  const lack = (inv8.wood | 0) < FJ.cost.wood || (inv8.stone | 0) < FJ.cost.stone;
  pre(lack, '재료가 모자란다(첫 도착은 빈손 · 의뢰에 낸 나머지뿐)', JSON.stringify({ wood: inv8.wood | 0, stone: inv8.stone | 0 }));
  ok(!!n8 && !n8.btn && n8.guide.indexOf(`나무 ${FJ.cost.wood}개와 돌 ${FJ.cost.stone}개가 있어야 합니다`) >= 0 && n8.guide.indexOf(`지금 나무 ${inv8.wood | 0}개와 돌 ${inv8.stone | 0}개`) >= 0,
    '★빈터 안 · 재료 모자람 — 단추 없음 · 무엇이 몇 개(서버 터 값) · 지금 몇 개(짐)', n8 && n8.guide);
  ok(!(await box()).btn, '단추가 화면에 없다(누를 수 없는 단추 0)');
  await snap('next-07-claim-lack');
  await page.evaluate((c) => window.__sendPrimary({ type: '__e2e_give', items: { wood: c.wood, stone: c.stone } }), FJ.cost);
  const n9 = await waitNext((n) => n.btn === 'claim');
  ok(!!n9 && n9.stage === 'claim' && n9.btn === 'claim' && n9.guide.indexOf('[C] 키로 선 자리에 터를 잡으십시오') >= 0, '★재료가 되면 "터 잡기" 단추 · C 키', n9 && n9.guide);
  await snap('next-08-claim-ready');
  const myC = () => page.evaluate(() => { const c = conns.get(primaryZoneId); const me = myPlayerId || myUsername; let n = 0; if (c && c.claims) for (const cl of c.claims.values()) if (cl.ownerPid === me && cl.kind === 'personal') n++; return n; });
  const k0 = await myC();
  await page.click('#onbNextBtn');
  presses.push('단추 터 잡기');
  let k1 = k0;
  for (let i = 0; i < 20 && k1 === k0; i++) { await sleep(300); k1 = await myC(); }
  ok(k1 === k0 + 1, '★단추 한 번에 터가 선다(서버 claim_added — 내 개인 사유지 하나)', `${k0} → ${k1}`);
  const n10 = await waitNext((n) => n.stage === 'build');
  ok(!!n10 && n10.stage === 'build' && n10.item === '내 집 짓기' && !n10.target && !n10.btn && n10.guide.indexOf('[Shift B] 에서 움집 터파기를 고르십시오') >= 0,
    '★칸이 "내 집 짓기" — 제 터 안 · 화살 없음 · 건축 판 키', n10 && n10.guide);
  await snap('next-09-build');

  // ── ⑧ 누른 수 ─────────────────────────────────────────────────────────────────
  console.log('\n⑧ 누른 수 — 첫 의뢰부터 가입 · 터까지');
  const iJ = presses.indexOf('단추 마을 가입'), iC = presses.indexOf('단추 터 잡기');
  ok(iJ >= 1 && iC === iJ + 1 && presses.slice(0, iJ).every((x) => x === 'Shift N'), '누른 곳 — 납품(Shift N) 뒤 가입 단추 한 번 · 터 단추 한 번', presses.join(' → '));
  console.log('  T1086_STEPS ' + JSON.stringify({ browser: process.env.E2E_BROWSER || 'chromium', presses, deliverKey: viaKey, deliverMsg: viaMsg }));

  console.log('\n⑨ 페이지 오류');
  ok(errs.length === 0, '페이지 오류 0', JSON.stringify(errs.slice(0, 3)));
  console.log(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===`);
  await browser.close(); shutdown(); process.exit(fail ? 1 : 0);
})().catch((e) => { console.log('  ✗ 하네스 예외: ' + (e && e.stack || e)); console.log(`\n=== ${pass + fail + 1}건 중 PASS ${pass} · FAIL ${fail + 1} ===`); shutdown(); process.exit(1); });
