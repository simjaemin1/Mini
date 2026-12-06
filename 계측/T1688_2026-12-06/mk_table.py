# T1688 표 — 팔 다섯: ⓐ ⓑ = T1687 원자료(/tmp/t1687 off · on — sim 무변) · ⓒ ⓓ ⓔ = /tmp/t1688 c · d · e
import json, sys, os, statistics as st, collections as C
A = {'ⓐ': ('/tmp/t1687', 'off'), 'ⓑ': ('/tmp/t1687', 'on'), 'ⓒ': ('/tmp/t1688', 'c'), 'ⓓ': ('/tmp/t1688', 'd'), 'ⓔ': ('/tmp/t1688', 'e')}
A = {k: v for k, v in A.items() if os.path.exists(f'{v[0]}/{v[1]}_raw.json')}
R = {k: json.load(open(f'{d}/{n}_raw.json')) for k, (d, n) in A.items()}
M = {k: json.load(open(f'{d}/{n}.json')) for k, (d, n) in A.items()}
LOG = {k: (open(f'{d}/{n}.log').read() if os.path.exists(f'{d}/{n}.log') else '') for k, (d, n) in A.items()}
GRAIN = {'food', 'wheat', 'rice', 'barley', 'millet', 'cooked_food'}
SH1678 = {'ⓐ': (45.0, 4.1, 21.4), 'ⓑ': (1.7, 46.1, 18.3)}   # T1678 표 §3(같은 세계 · 짐 수량 몫)
TAU = 0.03; c1, c2 = 1932, 3180
out = []; P = out.append
def q(x):
    x = sorted(x); n = len(x)
    if not n: return '—'
    f = lambda p: x[min(n - 1, int(p * (n - 1) + 0.5))]
    return f'{f(.5):.3g} ({f(.25):.3g} ~ {f(.75):.3g})'
def med(x): return st.median(x) if x else float('nan')
def pct(a, b): return f'{100*a/b:.1f} %' if b else '—'
P('# T1688 표 — 시드 1020 × 200날 · `T1545_JOB_SCALE=2` · `T1452_SHADOW=1` · 팔: ⓐ 끔 · ⓑ `T1649_PRICE_FLOW=1` · ⓒ ⓑ + `T1152_MARKET=1 T1152_ONLY=tc` · ⓓ ⓐ + 같은 둘 · ⓔ ⓒ + `T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1`\n')
for k in A:
    import re; m = re.search(r'\[T1688 손잡이\][^\n]*', LOG[k]); P(f'- {k} 판 머리: {m.group(0) if m else "(T1687 판 · 손잡이 끔 — T1152 안 줌)"}')
VD = {k: {(r[0], r[1]): r for r in R[k]['vd']} for k in A}
def starving(k): return {(d, i) for (d, i), r in VD[k].items() if r[2] > 0 and 0 <= r[3] < r[2]}
P('\n## 표(팔마다)\n')
hdr = ['곡식 다리 걸음 값 ÷ 기준 가까움 · 가운데 · 멂', '곡식 다리 남는 값 > 0', '굶는 마을-날', '그 가운데 곡식 짐이 그 마을로 떠난 날', '굶어 죽음', '끝 인구', '교역 수', '떠난 짐 몫 곡식 · 나무 · 돌', '곡식 값 하루 두 배 넘게 뛴 마을-날', '상한 닿은 마을-날(곡식 값)']
rows = {h: {} for h in hdr}
for k in A:
    L = [l for l in R[k]['legs'] if l[5] > 0]
    bands = [[l[9] / l[5] for l in L if lo < l[4] <= hi] for lo, hi in [(-1, c1), (c1, c2), (c2, 1e18)]]
    rows[hdr[0]][k] = ' · '.join(f'{med(b):.3g}' for b in bands)
    rows[hdr[1]][k] = pct(sum(1 for l in L if l[12] > 0), len(L))
    S = starving(k); rows[hdr[2]][k] = f'{len(S):,}'
    got = {(x[0], x[4]) for x in R[k]['it'] if x[2] in GRAIN and x[3]}
    rows[hdr[3]][k] = f'{len(S & got):,}'
    rows[hdr[4]][k] = f'{M[k]["fdDeadTot"]}'; rows[hdr[5]][k] = f'{M[k]["base"]["pop"]:,}'; rows[hdr[6]][k] = f'{M[k]["base"]["trades"]:,}'
    if 'it2' in R[k]:
        sh = C.Counter(); n = 0
        for x, u in zip(R[k]['it'], R[k]['it2']):
            if x[3]: sh['곡식' if x[2] in GRAIN else x[2]] += u; n += u
        rows[hdr[7]][k] = ' · '.join(pct(sh[g], n) for g in ('곡식', 'wood', 'stone'))
    else: rows[hdr[7]][k] = ' · '.join(f'{v:.1f} %' for v in SH1678[k]) + '(T1678)'
    on = R[k]['vd'] and R[k]['vd'][0][18] is not None
    by = C.defaultdict(list); cap = 0
    for (d, i), r in VD[k].items():
        x = r[18]
        if not x: continue
        flow = k in ('ⓑ', 'ⓒ', 'ⓔ')
        v = x[7] if flow else x[18] / (x[22] or 1)
        if (x[6] if flow else x[19]) == 1: cap += 1
        if v > 0: by[i].append((d, v))
    j = 0
    for xs in by.values():
        xs.sort()
        for (d0, a), (d1, b) in zip(xs, xs[1:]):
            if d1 == d0 + 1 and (b / a > 2 or a / b > 2): j += 1
    rows[hdr[8]][k] = f'{j:,}'; rows[hdr[9]][k] = f'{cap:,}'
P('| 칸 | ' + ' | '.join(A) + ' |'); P('|---|' + '---|' * len(A))
for h in hdr: P(f'| {h} | ' + ' | '.join(rows[h].get(k, '—') for k in A) + ' |')
P('\n(곡식 값 = 켬 꼴 팔(ⓑ ⓒ ⓔ)은 곡식 식량 1 단위 값 · 끔 꼴 팔(ⓐ ⓓ)은 옛 꼴 food 값 ÷ 기준 · 그 판이 실제로 쓴 꼴)')
# ③ 상인 하루 몫
for k in ('ⓒ', 'ⓓ', 'ⓔ'):
    if k not in R: continue
    L = R[k]['legs']; Lg = [l for l in L if len(l) > 13 and l[5] > 0]
    # 굶는 마을로 온 다리 가운데 가장 좋은 것(날마다)
    S = starving(k); byb = C.defaultdict(list)
    for l in Lg: 
        if (l[0], l[2]) in S: byb[(l[0], l[2])].append(l)
    best = [max(v, key=lambda l: l[12]) for v in byb.values()]
    P(f'\n- {k} 걸음 값의 뿌리(굶는 마을-날마다 그 마을로 온 가장 좋은 곡식 다리 · {len(best):,}): 걸음 값 ÷ 기준 {q([l[9]/l[5] for l in best])} = 상인 하루 몫 ÷ 기준 {q([l[13]/l[5] for l in best])} × 다리 날 {q([l[14] for l in best])} × 낱개 kg ÷ 몸 짐 {q([l[15] for l in best])}(× 말 사역 1) · (견줄 줄) 고정 수 때 3.76(T1687 ⓑ) · 모든 곡식 다리 상인 하루 몫 ÷ 기준 {q([l[13]/l[5] for l in Lg])}')
# ④ 끊는 줄 — ⓒ 굶는 날 가운데 안 선 날의 항
k = 'ⓒ'
if k in R:
    S = starving(k); got = {(x[0], x[4]) for x in R[k]['it'] if x[2] in GRAIN and x[3]}
    miss = S - got
    P(f'\n## ⓒ 끊는 줄 — 굶는 마을-날 {len(S):,} 가운데 곡식 짐이 안 간 날 {len(miss):,}({pct(len(miss), len(S))})')
    Ls = C.defaultdict(list)
    for l in R[k]['legs']: Ls[(l[0], l[2])].append(l)
    nolegs = sum(1 for x in miss if x not in Ls)
    allneg = [x for x in miss if x in Ls and all(l[12] <= 0 for l in Ls[x])]
    P(f'- 그 가운데 곡식 다리 자체가 없음 {nolegs:,} · 다리가 있고 모두 남는 값 ≤ 0 {len(allneg):,} · 남는 값 > 0 다리가 있었는데 다른 다리가 최고 {len(miss) - nolegs - len(allneg):,}')
    rows3 = [VD[k][x][18] for x in allneg if VD[k][x][18]]
    cols = 'Tc Ss Sf m e adj cl pg'.split(); I = {c: j for j, c in enumerate(cols)}
    if rows3:
        P(f'- 남는 값 ≤ 0 날의 받는 곳(T1687 §3 꼴): 쓸 양 {q([r[0] for r in rows3])} · 곳간 {q([r[1] for r in rows3])} · 듦(어제 산출 × 30) {q([r[2] for r in rows3])} · 비 {q([r[0]/max(1e-9, r[1]+r[2]) for r in rows3])} · 값 ÷ 기준 {q([r[7] for r in rows3])} · 상한 {pct(sum(1 for r in rows3 if r[6]==1), len(rows3))}')
        g = [max(Ls[x], key=lambda l: l[12]) for x in allneg]
        need = [min(((l[6]*(1+TAU)+l[9])/((1-TAU)*(1-l[10])))/l[8] for l in Ls[x] if l[8] > 0) for x in allneg]
        P(f'- 그 가장 좋은 다리: 받는 값 ÷ 기준 {q([l[8]/l[5] for l in g])} · 파는 값 {q([l[6]/l[5] for l in g])} · 걸음 값 {q([l[9]/l[5] for l in g])} · 손실 {q([l[10] for l in g])} · 거리 {q([l[4] for l in g])} · 상인 하루 몫 ÷ 기준 {q([l[13]/l[5] for l in g])}')
        P(f'- 남는 값 0 에 필요한 받는 값 = 실제의 {med(need):.3g} 배(사분위 {q(need)})')
    # 남는 값 > 0 다리가 있었는데 안 선 날 — 이긴 다리
    other = [x for x in miss if x in Ls and any(l[12] > 0 for l in Ls[x])]
    if other:
        P(f'- 남는 값 > 0 다리가 있었는데 안 간 날 {len(other):,}: 그 다리의 남는 값 가운데 {q([max(l[12] for l in Ls[x]) for x in other])}')
open('/tmp/t1688/표.md', 'w').write('\n'.join(out) + '\n'); print('\n'.join(out))
# 남는 값 > 0 곡식 다리를 가진 파는 마을의 그 차례에 이긴 짐
if 'ⓒ' in R:
    k = 'ⓒ'; S = starving(k); got = {(x[0], x[4]) for x in R[k]['it'] if x[2] in GRAIN and x[3]}
    pos = C.defaultdict(set)
    for l in R[k]['legs']:
        if l[12] > 0 and (l[0], l[2]) in S: pos[(l[0], l[2])].add(l[1])
    miss = [x for x in S - got if x in pos]
    itd = C.defaultdict(list)
    for x, u in zip(R[k]['it'], R[k]['it2']): itd[(x[0], x[1])].append(x)
    win = C.Counter(); n = 0
    for d, b in miss:
        for a in pos[(d, b)]:
            for x in itd.get((d, a), []): n += 1; win['곡식(다른 마을로)' if x[2] in GRAIN else x[2]] += 1
    out.append(f'- 그 날 그 마을로 남는 값 > 0 곡식 다리를 가진 파는 마을-날 {sum(len(pos[x]) for x in miss):,} · 그 마을이 그날 띄운 다리 {n:,}(모두 떠남 · 기회비용 문 0) · 이긴 짐: ' + ' · '.join(f'{a} {pct(b, n)}' for a, b in win.most_common(8)))
    open('/tmp/t1688/표.md', 'w').write('\n'.join(out) + '\n'); print(out[-1])
