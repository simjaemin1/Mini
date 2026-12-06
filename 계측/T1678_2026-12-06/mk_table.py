# T1678 표 — off_raw.json · on_raw.json(probe.js) → 표.md
import json, sys, statistics as st, collections as C
D = sys.argv[1] if len(sys.argv) > 1 else '/tmp/t1678'
R = {k: json.load(open(f'{D}/{k}_raw.json')) for k in ('off', 'on')}
M = {k: json.load(open(f'{D}/{k}.json')) for k in ('off', 'on')}
GRAIN = ['food', 'wheat', 'rice', 'barley', 'millet', 'cooked_food']
NF = ['wood', 'salt', 'tool']
out = []
P = out.append
def pct(a, b): return f'{100*a/b:.1f} %' if b else '—'
def med(x): return st.median(x) if x else float('nan')
P('# T1678 표 — 시드 1020 × 200날 · `T1545_JOB_SCALE=2` · 끔(종전 값표) ↔ 켬(`T1649_PRICE_FLOW=1`) · 탐침 `probe.js`(읽기만)\n')
for k in ('off', 'on'):
    b = M[k]['base']; P(f'- {k}: 인구 {b.get("pop")} · 굶어 죽음 {M[k].get("fdDeadTot")} · 교역 {b.get("trades")}(T1649 판과 같은 수 — 탐침이 세계를 안 건드림)')
# ① 깔때기
P('\n## ① 곡식 주문 후보 — 문마다(단위 = 마을 · 날 · 고리 차례 · 곡식 품목)\n')
P('| 문 | 끔 | 켬 |'); P('|---|---|---|')
F = {}
for k in ('off', 'on'):
    f = [0]*5
    for r, b in R[k]['funnel'].items():
        if r in GRAIN:
            for i in range(5): f[i] += b[i]
    F[k] = f
names = ['내보낼 몫(`_exportCandidatesV2`)을 지난 곡식 후보', '닿는 이웃이 하나라도(막힘 · 이미 보냄 · 정보 거리 지남)', '남는 값 > 0 인 다리가 하나라도(값 차 − 걸음 값 − 손실)', '그 차례의 최고 다리가 곡식(다른 품목에 짐)', '기회비용 문을 지나 떠남']
for i, n in enumerate(names):
    P(f'| {n} | {F["off"][i]:,} | {F["on"][i]:,} |')
P('\n문마다 떨어진 몫(앞 문을 지난 것 가운데):\n'); P('| 문 | 끔 | 켬 |'); P('|---|---|---|')
for i in range(1, 5):
    P(f'| {names[i]} | {pct(F["off"][i-1]-F["off"][i], F["off"][i-1])} | {pct(F["on"][i-1]-F["on"][i], F["on"][i-1])} |')
# 품목별
P('\n품목별(켬 · 끔):\n'); P('| 품목 | 끔 후보→떠남 | 켬 후보→떠남 | 켬 남는 값>0 |'); P('|---|---|---|---|')
for r in GRAIN:
    a = R['off']['funnel'].get(r); b = R['on']['funnel'].get(r)
    if not a and not b: continue
    a = a or [0]*5; b = b or [0]*5
    P(f'| {r} | {a[0]:,} → {a[4]:,} | {b[0]:,} → {b[4]:,} | {b[2]:,} |')
# 고리 앞(여유 일손 다 씀) 곡식 남는 마을-날
for k in ('off', 'on'):
    ad = R[k]['aday']; capg = sum(1 for x in ad if x[2] <= 0 and len(x) > 5 and x[5] == 1); tot = len(ad)
    candd = sum(1 for x in ad if x[4]); P(f'\n- {k}: 고리에 들어간 마을-날 {tot:,} · 여유 일손이 없어 고리를 안 돈 날 가운데 곡식 내보낼 몫이 있던 날 {capg:,} · 곡식 후보가 선 마을-날 {candd:,}')
# 굶는 마을-날 · 이웃
P('\n### 굶는 마을-날(곳간 식량 환산 < 인구 × 1) — 닿는 이웃에 곡식 내보낼 몫이 있었는데 그 이웃 → 이 마을 곡식 짐이 안 선 날\n')
stage_name = {0.5: '고리 앞(여유 일손 다 씀)', 1: '닿지 않음(막힘 · 이미 보냄 · 정보 거리)', 2: '남는 값 ≤ 0', 3: '남는 값 > 0 인데 다른 품목 · 다른 곳이 최고', 4: '최고인데 기회비용 문', 5: '떠남'}
P('| | 끔 | 켬 |'); P('|---|---|---|')
SV = {}
for k in ('off', 'on'):
    starving = {(d, i) for d, i, N, fe, dd, rc, own in R[k]['vd'] if N > 0 and fe >= 0 and fe < N}
    best = C.defaultdict(float)
    for d, a, b, s in R[k]['pairs']:
        if (d, b) in starving and s > best[(d, b)]: best[(d, b)] = s
    cnt = C.Counter(best.values())
    SV[k] = (len(starving), cnt, sum(1 for x in starving if x in best))
for row in ['굶는 마을-날', '그 가운데 이웃에 곡식 몫이 있던 날'] + [stage_name[s] for s in sorted(stage_name)]:
    vals = []
    for k in ('off', 'on'):
        n, cnt, nb = SV[k]
        if row == '굶는 마을-날': vals.append(f'{n:,}')
        elif row.startswith('그 가운데'): vals.append(f'{nb:,}')
        else:
            s = [x for x in stage_name if stage_name[x] == row][0]; vals.append(f'{cnt.get(s,0):,} ({pct(cnt.get(s,0), nb)})')
    P(f'| {row}(가장 멀리 간 이웃의 문) | {vals[0]} | {vals[1]} |' if row in stage_name.values() else f'| {row} | {vals[0]} | {vals[1]} |')
# ② 굶어 죽음
P('\n## ② 굶어 죽음 — 마을별(켬에서 죽음이 난 마을)\n')
def per_v(k):
    o = C.defaultdict(lambda: [0, 0.0, 0.0, [], []])
    for d, i, N, fe, dd, rc, own in R[k]['vd']:
        x = o[i]; x[0] += dd; x[1] += rc; x[2] += own; x[3].append(N); x[4].append((d, dd))
    return o
A, B = per_v('off'), per_v('on')
vn = R['on']['vName']; vno = {n: i for i, n in enumerate(R['off']['vName'])}
P('| 마을 | 죽음 끔 → 켬 | 받은 먹을 것(식량 환산 · 200날) 끔 → 켬 | 제 산출 끔 → 켬 | 인구 가운데 끔 → 켬 | 죽은 날 |'); P('|---|---|---|---|---|---|')
dead_on = sorted(((B[i][0], i) for i in B if B[i][0] > 0), reverse=True)
sumA = [0, 0, 0]; sumB = [0, 0, 0]
cls = C.Counter()
for n, i in dead_on:
    name = vn[i]; j = vno.get(name); a = A.get(j, [0, 0, 0, [0], []]) if j is not None else [0, 0, 0, [0], []]; b = B[i]
    days = [d for d, x in b[4] if x > 0]
    P(f'| {name} | {a[0]} → {b[0]} | {a[1]:,.0f} → {b[1]:,.0f} | {a[2]:,.0f} → {b[2]:,.0f} | {med(a[3]):.0f} → {med(b[3]):.0f} | {min(days)}–{max(days)} ({len(days)}날) |')
    # 가르기: 짐이 줄었나(받은 것 < 끔의 절반) · 사람이 늘었나(인구 가운데 > 끔 × 1.25)
    lessC = b[1] < 0.5 * a[1]; moreP = med(b[3]) > 1.25 * med(a[3])
    cls[('짐 줄음' if lessC else '') + (' · ' if lessC and moreP else '') + ('사람 늚' if moreP else '') or '둘 다 아님'] += n
P('\n가르기(죽음 수 기준 · 받은 먹을 것 < 끔의 절반 = "짐이 안 옴" · 인구 가운데 > 끔 × 1.25 = "사람이 늚"): ' + ' · '.join(f'{k} {v}' for k, v in cls.most_common()))
# ③ 나무가 이긴 주문
P('\n## ③ 이긴 다리(떠난 것) — 품목 몫(짐 수량)\n')
def share(k, idx_r=2, idx_l=5, idx_n=6):
    c = C.Counter(); n = 0
    for it in R[k]['iters']:
        if it[idx_l]: c[it[idx_r]] += it[idx_n]; n += it[idx_n]
    return c, n
P('| 품목 | 끔 | 켬 |'); P('|---|---|---|')
ca, na = share('off'); cb, nb = share('on')
grp = lambda r: '곡식' if r in GRAIN else r
ga = C.Counter(); gb = C.Counter()
for r, v in ca.items(): ga[grp(r)] += v
for r, v in cb.items(): gb[grp(r)] += v
for r in ['곡식', 'wood', 'stone', 'fish', 'salt', 'tool', 'meat']:
    P(f'| {r} | {pct(ga[r], na)} | {pct(gb[r], nb)} |')
P(f'| 떠난 짐 수량 합 | {na:,.0f} | {nb:,.0f} |')
for k in ('off', 'on'):
    W = [it for it in R[k]['iters'] if it[5] and it[2] == 'wood']
    gap = [it[7] for it in W]; rel = [it[9] / it[8] for it in W if it[8] > 0]
    alt = [it for it in W if it[10] is not None]
    altpos = [it for it in alt if it[10] > 0]
    fl = C.Counter()
    for it in W:
        if it[12]:
            (ca1, fa), (cb1, fb) = it[12]
            fl['파는 곳 값 바닥' if ca1 == -1 else '파는 곳 값 상한' if ca1 == 1 else '파는 곳 값 사이'] += 1
            fl['받는 곳 값 바닥' if cb1 == -1 else '받는 곳 값 상한' if cb1 == 1 else '받는 곳 값 사이'] += 1
            if fb: fl['받는 곳 재고 바닥 0.1'] += 1
            if fa: fl['파는 곳 재고 바닥 0.1'] += 1
    P(f'\n- {k}: 나무가 이겨 떠난 다리 {len(W):,} · 값 차(받는 값 − 파는 값) 가운데 {med(gap):.3g} · 받는 값 ÷ 파는 값 가운데 {med(rel):.3g} · 그 차례에 곡식 다리가 있던 것 {len(alt):,}(남는 값 > 0 {len(altpos):,}) · 그때 곡식 다리 남는 값 가운데 {med([it[10] for it in alt]):.3g} ↔ 이긴 나무 남는 값 가운데 {med([it[3] for it in W]):.3g}')
    P('  - 닿은 곳: ' + ' · '.join(f'{a} {pct(b, len(W))}' for a, b in sorted(fl.items())))
# ④ 먹지 않는 것 같은 꼴
P('\n## ④ 나무 · 소금 · 연장 — 지금 값 ↔ 같은 꼴(같은 T · 쓸 양 ÷ (T 뒤 곳간 + T 동안 듦) · 재고 바닥 0.1 걷음 · 식은 안 고침)\n')
P('쓸 양: 가 = 실소비 흐름 `_consEMA`(v1 `_cons` 계측 · 정본 흐름) · 나 = 정본에 적힌 1인 몫(나무 v2 `SUBSISTENCE_PER_NPC.wood` 0.05 주거만 — 땔감 몫 수 없음 · 소금 v1 `SALT_DAILY_PC` 0.01 · 연장 v1 `DAILY_TOOL_WEAR_PER_FARMER` 0.02 · `…_OTHER` 0.01 — v2 `SUBSISTENCE_PER_NPC.tool` 0.005 와 다른 수)\n')
P('| 판 · 품목 | 지금 가운데 / 최대 | 가 가운데 / 최대 | 나 가운데 / 최대 | 하루 두 배 넘게 뛴 날 지금 · 가 · 나 | 바닥/상한 닿은 날 지금 · 가 · 나 | 재고 바닥 0.1 날(지금) |'); P('|---|---|---|---|---|---|---|')
for k in ('off', 'on'):
    for ri, r in enumerate(NF):
        rows = [x for x in R[k]['nf'] if x[2] == ri and x[0] >= 1]
        by = C.defaultdict(list)
        for x in rows: by[x[1]].append(x)
        def jumps(col):
            j = 0
            for v, xs in by.items():
                xs.sort()
                for p, q in zip(xs, xs[1:]):
                    if q[0] == p[0] + 1 and p[col] > 0 and q[col] > 0 and (q[col] / p[col] > 2 or p[col] / q[col] > 2): j += 1
            return j
        o = [x[3] for x in rows]; a = [x[6] for x in rows]; b = [x[8] for x in rows]
        lim = lambda col: f'{sum(1 for x in rows if x[col] == -1):,}/{sum(1 for x in rows if x[col] == 1):,}'
        P(f'| {k} · {r} | {med(o):.3g} / {max(o):.4g} | {med(a):.3g} / {max(a):.4g} | {med(b):.3g} / {max(b):.4g} | {jumps(3):,} · {jumps(6):,} · {jumps(8):,} | {lim(4)} · {lim(7)} · {lim(9)} | {sum(x[5] for x in rows):,} |')
P('\n(품목-날 수 = 51마을 × 200날 = 10,200 · 같은 날 수 T = 30 · 붕괴 `DECAY_V2` 그대로)')
for k in ('off', 'on'):
    for ri, r in enumerate(NF):
        rows = [x for x in R[k]['nf'] if x[2] == ri and x[0] >= 1]
        z = sum(1 for x in rows if x[12] <= 0 and x[13] <= 0); zu = sum(1 for x in rows if x[12] <= 0 and x[13] <= 0 and x[10] <= 0)
        P(f'- {k} · {r}: 곳간 0 · 그날 듦 0 인 품목-날 {z:,}(그 가운데 실소비도 0 {zu:,}) — 이 칸에선 새 꼴이 0 ÷ 0 · 쓸 양 > 0 이면 상한 · 0 이면 바닥')
# ⑤ 그 값표로 짐 몫 다시 셈
P('\n## ⑤ 켬 판의 같은 다리 목록을 나무 · 소금 · 연장 새 꼴(가) 값으로 다시 고른 짐 몫(원자료 위 · 판 아님 · 차례마다 한 번)\n')
def share_cf(k):
    c = C.Counter(); n = 0
    for it in R[k]['iters']:
        if it[14]: c[grp(it[13])] += it[15]; n += it[15]
    return c, n
cc, nc = share_cf('on'); cco, nco = share_cf('off')
P('| 품목 | 켬 실제 | 켬 + 새 꼴 다시 고름 | (끔 + 새 꼴) |'); P('|---|---|---|---|')
for r in ['곡식', 'wood', 'stone', 'fish', 'salt', 'tool', 'meat']:
    P(f'| {r} | {pct(gb[r], nb)} | {pct(cc[r], nc)} | {pct(cco[r], nco)} |')
P(f'| 떠난 짐 수량 합 | {nb:,.0f} | {nc:,.0f} | {nco:,.0f} |')
# ① 다시: 곡식 후보 깔때기를 새 꼴에서
for k in ('on',):
    n4 = sum(1 for it in R[k]['iters'] if it[13] in GRAIN); n5 = sum(1 for it in R[k]['iters'] if it[13] in GRAIN and it[14])
    P(f'\n- 켬 + 새 꼴: 곡식이 최고 다리인 차례 {n4:,} · 떠남 {n5:,}(실제 켬 최고 {F["on"][3]:,} · 떠남 {F["on"][4]:,})')
# ⑥
P('\n## ⑥ T1637 저울의 먹는 값 × 식단 몫 m_g — 직업 저울(실현 배분) 1등이 갈리는 마을-날\n')
for k in ('off', 'on'):
    j = R[k]['jobs6']; P(f'- {k}: {j["diff"]:,} / {j["n"]:,} = {pct(j["diff"], j["n"])}')
    cj = C.Counter((a, b) for d, v, a, b in j['rows']); P('  - 갈린 쌍(곱하지 않음 → 곱함): ' + ' · '.join(f'{a}→{b} {n}' for (a, b), n in cj.most_common(6)))
open(f'{D}/표.md', 'w').write('\n'.join(out) + '\n'); print('\n'.join(out))
