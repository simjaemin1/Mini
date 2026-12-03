#!/usr/bin/env python3
# 0-가 · 0-나 결과 표 — 결과 폴더(JSON) → 마크다운 + 판정(본 세션이 정한 규칙 ⓐ~ⓓ)
import json, glob, os, sys
R = sys.argv[1] if len(sys.argv) > 1 else '/tmp/t1553-data/res'
def load(p):
    try: return json.load(open(p))
    except Exception: return None
rows = {}
print('| 엔진 | 팔 | 판 | 지형 자료 빠진 프레임 | 틈 합 Σ | 틈 프레임 수 | 가장 긴 틈(ms) | 건물 늦게 듦(채) | 평균 fps | 프레임 | 걸은 px · 초 | 오류 |')
print('|---|---|---|---|---|---|---|---|---|---|---|---|')
for eng in ('webkit', 'chrome'):
    for arm in ('off', 'on'):
        for run in (1, 2):
            o = load(f'{R}/gate-walk-{eng}-{arm}-{run}.json')
            if not o or not o.get('T'):
                print(f'| {eng} | {"끔" if arm=="off" else "켬"} | {run} | 못 잼 | | | | | | | | {(o or {}).get("err","없음")[:60] if o else "없음"} |'); continue
            T = o['T']; fps = T['frames'] / (T['walkMs'] / 1000)
            rows[(eng, arm, run)] = dict(noTerr=T['noTerr'], miss=T['sumMiss'], fm=T['framesMiss'], mx=T['maxRunMs'], late=T['lateBld'], fps=fps)
            print(f'| {eng} | {"끔" if arm=="off" else "켬"} | {run} | {T["noTerr"]} | {T["sumMiss"]} | {T["framesMiss"]} | {round(T["maxRunMs"])} | {T["lateBld"]} | {fps:.1f} | {T["frames"]} | {T["px"]} · {round(T["walkMs"]/1000)} | {o.get("err") or ""} |')
print()
ok_all = True
for eng in ('webkit', 'chrome'):
    off = [rows.get((eng, 'off', r)) for r in (1, 2)]; on = [rows.get((eng, 'on', r)) for r in (1, 2)]
    if None in off or None in on: print(f'{eng}: 판 빠짐 — 판정 못 함'); ok_all = False; continue
    a = all(x['noTerr'] == 0 for x in off + on)
    moff = sum(x['miss'] for x in off) / 2; mon = sum(x['miss'] for x in on) / 2
    b = mon <= moff * 1.15 + 10
    xoff = max(x['mx'] for x in off); xon = max(x['mx'] for x in on)
    c = xon <= xoff + 300
    loff = sum(x['late'] for x in off) / 2; lon = max(x['late'] for x in on)   # ⓓ 켬 건물 늦게 듦 <= 끔 (평균 끔 · 켬 판 각각? 최대로 엄격히 견줌)
    d = lon <= loff if False else (sum(x['late'] for x in on) / 2 <= loff)
    d_strict = all(x['late'] <= max(y['late'] for y in off) for x in on)
    print(f'{eng}: ⓐ 빠진 프레임 0 = {a} · ⓑ 틈 합 켬 {mon:.1f} ≤ 끔 {moff:.1f}×1.15+10 = {moff*1.15+10:.1f} → {b} · ⓒ 가장 긴 틈 켬 최대 {xon:.0f} ≤ 끔 최대 {xoff:.0f}+300 → {c} · ⓓ 건물 늦게 듦 켬 평균 {sum(x["late"] for x in on)/2} ≤ 끔 평균 {loff} → {d} (판마다 켬 최대 ≤ 끔 최대: {d_strict})')
    ok_all = ok_all and a and b and c and d
print('0-가 =', '섬' if ok_all else '안 섬')
# 0-나
print()
def key(t): return (t['lab'], t['it'], tuple(t['cell']))
for rule in (0, 1):
    a = load(f'{R}/gate-ghost-chrome-off-rule{rule}.json'); b = load(f'{R}/gate-ghost-chrome-on-rule{rule}.json')
    if not a or not b or not a.get('ghost') or not b.get('ghost'): print(f'0-나 rule{rule}: 판 빠짐'); continue
    n = 0; diff = []; reasons = {}; blocked = 0; peek = {}
    for ga, gb in zip(a['ghost'], b['ghost']):
        for ta, tb in zip(ga['targets'], gb['targets']):
            n += 1
            fa = (ta['blocked'], ta['pre'], ta['noAt'], ta['st1440'], ta['vil'], ta['text']); fb = (tb['blocked'], tb['pre'], tb['noAt'], tb['st1440'], tb['vil'], tb['text'])
            if fa != fb or ta['cell'] != tb['cell']: diff.append((ga['spot'], ta['lab'], ta['it'], fa, fb))
            blocked += 1 if ta['blocked'] else 0
            peek[str(ta['st1440'])] = peek.get(str(ta['st1440']), 0) + 1
    print(f'0-나 rule{rule}: 자리 {[ (g["spot"], g["at"]) for g in a["ghost"]]} · 켬/끔 위치 같음 {[g["at"] for g in a["ghost"]] == [g["at"] for g in b["ghost"]]} · 목표×물건 {n} · 다른 답 {len(diff)} · 막힘 {blocked} · t1440 답 분포 {peek} · 플래그 끔 {a.get("flags")} 켬 {b.get("flags")}')
    for d in diff[:5]: print('   다름', d)
