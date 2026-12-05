# T1664 할 일 1 — 뜻밖의 차(x)를 줄로 가른 치우침 표 · 계측기 t1664-probe.js 의 probe.json 위에서
#   python3 -I t1664-ana.py <raw 폴더(NEW_1020/probe.json)> <표 출력 .md>
#   날마다 마을마다: lhs = (곳간 차 dS − 못 먹은 몫 gap − 예상 pN) = 뜻밖의 차(금액) · Δx = lhs ÷ pC(그 날 하루치).
#   줄 = 실제 − 예상: 밭 거둠(farm − pF) · 철 없는 흐름(addProduce 들어온 몫 − 밭 거둠 − pNf) · 길 위의 짐(캐러밴 들어온 몫 − pCv) · 먹은 것(−eatSig + C) ·
#        썩음(−rotSig + pRot) · 장부가 안 세는 것(그 밖 곳간 들고 남 = 나간 짐 · 시장 팔기 · 생계 소비 · …) · 식량환산 값 바뀜(val) · 못 먹은 몫(−gap).
#   곳간 낱개 차는 호출 자리별 Proxy 로 셈(sigs) — 줄의 합 + val = dS 라 대수 잔차는 구조상 0 · 진짜 검사는 Σ줄 ÷ pC ↔ 장부 x 의 날 차(Δx 반올림 포함).
import sys, os, json, re, statistics as st
RAW, OUT = sys.argv[1], sys.argv[2]
NAMES = ['농촌9', '농촌14', '광산2', '농촌11', '농촌10', '농촌18', '농촌20']
NOBIAS = ['광산2', '농촌11']
rec = json.load(open(os.path.join(RAW, 'NEW_1020', 'probe.json')))
SIGS = rec['sigs']; VIL = rec['vil']

def cat(sig):
    fn = sig.split('<')[0]
    if fn.startswith('addProduce'): return 'prod'
    if fn.startswith('consumeFood'): return 'eat'
    if fn.startswith('tickDecay'): return 'rot'
    if fn.startswith('tickTradeV2Steps'): return 'tstep'
    if fn.startswith('tickSubsistence'): return 'subs'
    if re.match(r'(_caravanTrade|_homeDepositV2|_caravanStepV2|tickCaravansV2|_xz|basket)', fn) or 'tickCaravansV2' in sig or 'settleMarketsV2' in sig: return 'road'
    return 'other'
CAT = [cat(s) for s in SIGS]
LINES = ['field', 'flow', 'road_in', 'eat', 'rot', 'trade_out', 'step_out', 'subs_out', 'other_out', 'other_in', 'val', 'gap']
LN = {'field': '밭 거둠', 'flow': '철 없는 흐름(사냥·채집·물고기 등 생산)', 'road_in': '길 위의 짐(들어온 것)', 'eat': '먹은 것(실제 − 하루치 C)', 'rot': '썩음',
      'trade_out': '나간 짐(캐러밴 시장 정산에서 나간 것)', 'step_out': '거래 걸음(tickTradeV2Steps)에서 나간 것', 'subs_out': '생계 소비(tickSubsistence)', 'other_out': '그 밖 곳간에서 빠진 것(위 둘 말고 · 세금 · 조공 · 군량도 여기)', 'other_in': '그 밖 곳간에 든 것', 'val': '식량환산 값 바뀜', 'gap': '못 먹은 몫(−gap)'}

def day_lines(L):
    pF, pNf, pCv, C, pRot = L['parts']
    pos = {'prod': 0.0, 'eat': 0.0, 'rot': 0.0, 'road': 0.0, 'other': 0.0, 'tstep': 0.0, 'subs': 0.0}; neg = dict(pos)
    for k, v in L['sg'].items():
        k = int(k); c = CAT[k // 2]
        if k % 2 == 0: pos[c] += v
        else: neg[c] += v
    prod = pos['prod'] + neg['prod']; eatS = pos['eat'] + neg['eat']; rotS = pos['rot'] + neg['rot']
    d = {}
    d['field'] = L['farm'] - pF
    d['flow'] = prod - L['farm'] - pNf
    d['road_in'] = pos['road'] - pCv
    d['eat'] = eatS + C            # eatS 는 음수(먹어 빠짐) · 예상 −C
    d['rot'] = rotS + pRot
    d['trade_out'] = neg['road']
    d['step_out'] = neg['tstep'] + pos['tstep']
    d['subs_out'] = neg['subs'] + pos['subs']
    d['other_out'] = neg['other']
    d['other_in'] = pos['other']
    d['val'] = L['val']
    d['gap'] = -L['gap']
    lhs = L['dS'] - L['gap'] - L['pN']
    d['_act'] = [L['farm'], prod - L['farm'], pos['road'], neg['road'], neg['tstep'] + pos['tstep'], neg['subs'] + pos['subs'], neg['other'] + pos['other']]
    d['_pr'] = [pF, pNf, pCv]
    d['_res'] = lhs - sum(d[k] for k in LINES)
    d['_lhs'] = lhs
    # 메모: 먹은 줄 가운데 사람 수 바뀜 몫 = −하루치 × (N1 − N0)/2 (한 날 안 늘고 준 시각을 모르므로 가운데로 어림)
    D = L['pC'] / L['N0'] if L['N0'] else 0
    d['_pop'] = -D * (L['N1'] - L['N0']) / 2.0
    d['_eatLed'] = (-L['eat']) + C - d['eat']   # 곳간 낱개로 센 먹음 ↔ 장부 R.eat 의 차
    return d

per = {}
for j, nm in enumerate(VIL):
    rows = []; xs = []; prevx = None; prevd = None
    for day in rec['days']:
        V = day['V']; L = V['L'][j]; x = V['x'][j]; dd = V['d'][j]
        if L is None or not (L['pC'] > 0): prevx, prevd = x, dd; continue
        d = day_lines(L); pC = L['pC']
        r = {k: d[k] / pC for k in LINES}
        r['bias'] = d['_lhs'] / pC; r['res'] = d['_res'] / pC; r['pop'] = d['_pop'] / pC; r['eatLed'] = d['_eatLed'] / pC
        r['dx'] = (x - prevx) if (prevx is not None and prevd is not None and dd == prevd + 1 and x is not None) else None
        r['nfnet'] = sum(r[k] for k in ['flow', 'road_in', 'trade_out', 'step_out', 'subs_out', 'other_out', 'other_in'])
        r['act'] = [a / pC for a in d['_act']]; r['pr'] = [a / pC for a in d['_pr']]
        r['day'] = L['d']; r['n'] = L['N1']
        rows.append(r); prevx, prevd = x, dd
    ks = [k for day in rec['days'] for k in [day['V']['k'][j]] if k is not None]
    per[nm] = (rows, ks)

mean = lambda a: sum(a) / len(a) if a else float('nan')
def q(a, p):
    a = sorted(a); 
    if not a: return float('nan')
    i = (len(a) - 1) * p; lo = int(i); hi = min(lo + 1, len(a) - 1); return a[lo] + (a[hi] - a[lo]) * (i - lo)
f = lambda x, p=2: '–' if x != x else '%.*f' % (p, x)
M = {}
for nm, (rows, ks) in per.items():
    if len(rows) < 30: continue
    m = {k: mean([r[k] for r in rows]) for k in LINES + ['bias', 'res', 'pop', 'eatLed']}
    dxs = [r['dx'] for r in rows if r['dx'] is not None]
    m['dxmean'] = mean(dxs); m['dxdiff'] = mean([abs(r['dx'] - r['bias']) for r in rows if r['dx'] is not None]) if dxs else 0.0; m['maxres'] = max(abs(r['res']) for r in rows)
    m['outall'] = sum(m[k] for k in ['trade_out', 'step_out', 'subs_out', 'other_out']); m['inall'] = m['flow'] + m['road_in'] + m['other_in']
    m['nfnet'] = mean([r['nfnet'] for r in rows]); m['act'] = [mean([r['act'][i] for r in rows]) for i in range(7)]; m['pr'] = [mean([r['pr'][i] for r in rows]) for i in range(3)]
    m['n'] = len(rows); m['k'] = ks; M[nm] = m
allv = list(M)
med = {k: st.median([M[v][k] for v in allv]) for k in LINES + ['bias', 'res', 'pop', 'eatLed', 'nfnet', 'outall', 'inall']}
medA = [st.median([M[v]['act'][i] for v in allv]) for i in range(7)]; medP = [st.median([M[v]['pr'][i] for v in allv]) for i in range(3)]

def top(m, nlines=3):
    b = m['bias']
    cand = sorted([(m[k] * (1 if b < 0 else -1) * -1, k) for k in LINES], key=lambda t: t[0])  # 치우침과 같은 부호인 줄을 큰 순서로
    same = sorted([k for k in LINES if m[k] * b > 0], key=lambda k: -abs(m[k]))
    cum, out = 0.0, []
    for k in same[:nlines]:
        cum += m[k] / b if b else 0; out.append((k, m[k] / b if b else float('nan'), cum))
    return out

o = []
o.append('# T1664 할 일 1 — 앞날 장부의 치우침을 줄로 가른 표 (시드 1020 × 365날 · T1619 켬 · 제품 코드 0)\n')
o.append('단위: 날치/날 = (곳간 차 금액) ÷ 그 날 하루치 pC(= 마을 사람 × 하루 1인 식량). 줄 = 실제 − 예상. 치우침 = 뜻밖의 차의 날 평균 = 줄의 합.\n')
nrows = sum(m['n'] for m in M.values())
o.append('마을 %d · 마을 날 %d · 줄의 합 ↔ 곳간 차 잔차(구조상 0) 최대 %.2e · 줄의 합 ÷ pC ↔ 장부 x 의 날 차 평균 절대차 %.4f(x 반올림 1/1000 · 하루 넘게 뜬 날 제외)\n' % (len(M), nrows, max(m['maxres'] for m in M.values()), mean([m['dxdiff'] for m in M.values() if m['dxdiff'] == m['dxdiff']])))
o.append('## 1. 고비 마을 일곱 + 전 마을 가운데 값(날치/날 · 날 평균)\n')
hdr = '| 마을 | 날 | 치우침(Δx 평균) | ' + ' | '.join(LN[k].split('(')[0] for k in LINES) + ' | 잔차 |'
o.append(hdr); o.append('|' + '---|' * (len(LINES) + 4))
for nm in NAMES + ['가운데(전 마을 %d)' % len(allv)]:
    m = M.get(nm) if nm in M else med
    if m is None: continue
    n = M[nm]['n'] if nm in M else '–'
    o.append('| %s | %s | **%s** | ' % (nm, n, f(m['bias'])) + ' | '.join(f(m[k]) for k in LINES) + ' | %s |' % f(m['res'], 4))
o.append('')
o.append('## 2. 치우침(음수 = 장부가 들어올 것을 많게 봄)에 같은 부호로 더하는 줄 — 크기 순 · 누적 몫\n')
o.append('| 마을 | 치우침 | 1위 줄 (몫) | 2위 줄 (몫) | 3위 줄 (몫) | 3줄 누적 | 절반 넘는 줄 |'); o.append('|---|---|---|---|---|---|---|')
verdict = []
for nm in NAMES + ['가운데']:
    m = M.get(nm) if nm in M else med
    if m is None: continue
    t = top(m); cells = ['%s (%.0f %%)' % (LN[k].split('(')[0], s * 100) for k, s, c in t] + ['–'] * (3 - len(t))
    cum = t[-1][2] if t else float('nan')
    over = [LN[k].split('(')[0] for k, s, c in t if s > 0.5]
    first = None
    for i, (k, s, c) in enumerate(t):
        if c > 0.5: first = i + 1; break
    o.append('| %s | %s | %s | %s | %s | %.0f %% | %s |' % (nm, f(m['bias']), cells[0], cells[1], cells[2], cum * 100 if cum == cum else float('nan'), ('하나: ' + over[0]) if over else ('%d줄 합쳐서' % first if first else '세 줄로도 절반 못 댐')))
    verdict.append((nm, first, over))
o.append('')
o.append('## 1b. 합쳐서 보면 — 장부의 예상 ⓑ(철 없는 흐름) + ⓒ(길 위의 짐)는 **순** 흐름(들어온 것 − 나간 것)을 한 줄로 예상하는데 실제는 갈래로 센다 (날치/날 · 날 평균)\n')
o.append('| 마을 | 예상 밭(ⓐ) | 실제 밭 | 예상 ⓑ 흐름 | 예상 ⓒ 길 위 | 예상 합(ⓑ+ⓒ) | 실제 생산(밭 뺀) | 실제 들어온 짐 | 실제 나간 짐 | 실제 거래 걸음 | 실제 생계 | 실제 그 밖(순) | 실제 순합 | 순흐름 차(실제 − 예상) | 치우침 |'); o.append('|' + '---|' * 15)
for nm in NAMES + ['가운데(전 마을)']:
    if nm in M: m = M[nm]; A = m['act']; P = m['pr']
    else: m = med; A = medA; P = medP
    net = A[1] + A[2] + A[3] + A[4] + A[5] + A[6]
    o.append('| %s | %s | %s | %s | %s | %s | %s | %s | %s | %s | %s | %s | %s | **%s** | %s |' % (nm, f(P[0]), f(A[0]), f(P[1]), f(P[2]), f(P[1] + P[2]), f(A[1]), f(A[2]), f(A[3]), f(A[4]), f(A[5]), f(A[6]), f(net), f(net - P[1] - P[2]), f(m['bias'])))
o.append('')
o.append('순흐름 차 = 철 없는 흐름 + 길 위의 짐 + 나간 것들 + 그 밖의 합(= 치우침에서 밭 · 먹음 · 썩음 · 값 · 못 먹은 몫을 뺀 것). **이 한 덩이(순 비농사 흐름)가 치우침의 거의 전부인가**를 아래 2b 가 센다.\n')
o.append('## 2b. 줄 묶음으로 센 치우침 몫 — 밭 · 순 비농사 흐름 · 먹음 · 썩음 · 식량환산 · 못 먹은 몫\n')
o.append('| 마을 | 치우침 | 밭 | 순 비농사 흐름 | 먹음 | 썩음 | 식량환산 값 | 못 먹은 몫 | 순 비농사 흐름의 몫 | 장부가 안 세는 나간 것 합(나간 짐+거래 걸음+생계+그 밖) | 그 몫 | 들어온 쪽 차(생산+짐+그 밖 든 것) |'); o.append('|---|---|---|---|---|---|---|---|---|---|---|---|')
for nm in NAMES + ['가운데']:
    m = M.get(nm) if nm in M else med
    o.append('| %s | %s | %s | %s | %s | %s | %s | %s | %.0f %% | %s | %.0f %% | %s |' % (nm, f(m['bias']), f(m['field']), f(m['nfnet']), f(m['eat']), f(m['rot']), f(m['val'], 3), f(m['gap']), 100 * m['nfnet'] / m['bias'] if m['bias'] else float('nan'), f(m['outall']), 100 * m['outall'] / m['bias'] if m['bias'] else float('nan'), f(m['inall'])))
o.append('')
o.append('## 3. 치우침 없는 마을 둘(광산2 · 농촌11)은 무엇이 다른가 — 줄마다 (비치우침 둘 평균) − (치우침 있는 다섯 평균)\n')
bi = [v for v in NAMES if v not in NOBIAS and v in M]; ni = [v for v in NOBIAS if v in M]
o.append('| 줄 | 치우침 없는 둘 평균 | 있는 다섯 평균 | 차 |'); o.append('|---|---|---|---|')
for k in LINES + ['bias']:
    a = mean([M[v][k] for v in ni]); b = mean([M[v][k] for v in bi])
    o.append('| %s | %s | %s | %s |' % (LN.get(k, '합(치우침)'), f(a), f(b), f(a - b)))
o.append('')
o.append('## 4. 식량환산 값이 바뀌어 생긴 몫(흐름이 아님 · 따로) · 사람 수 바뀐 몫(먹은 줄 안의 메모)\n')
o.append('| 마을 | 식량환산 값 바뀜 | 먹은 줄 안 사람 수 몫(어림) | 먹은 줄 − 사람 수 몫 | 곳간 낱개 먹음 ↔ 장부 R.eat 차 |'); o.append('|---|---|---|---|---|')
for nm in NAMES + ['가운데']:
    m = M.get(nm) if nm in M else med
    o.append('| %s | %s | %s | %s | %s |' % (nm, f(m['val'], 3), f(m['pop'], 3), f(m['eat'] - m['pop'], 3), f(m['eatLed'], 4)))
o.append('')
o.append('## 5. 앞날 걸음의 골 날 k (t1619NeedFood 가 그날 다시 셈한 칸 `t19.k` · 마을 날마다 · 0 = 걸음 안 골이 오늘)\n')
o.append('| 마을 | 칸 수 | 가운데 | 1사분 | 3사분 | 평균 |'); o.append('|---|---|---|---|---|---|')
allk = []
for nm in NAMES:
    if nm not in M: continue
    ks = M[nm]['k']; allk += ks
    o.append('| %s | %d | %s | %s | %s | %s |' % (nm, len(ks), f(q(ks, .5), 0), f(q(ks, .25), 0), f(q(ks, .75), 0), f(mean(ks), 1)))
pk = [k for v in M.values() for k in v['k']]
o.append('| 고비 일곱 합침 | %d | %s | %s | %s | %s |' % (len(allk), f(q(allk, .5), 0), f(q(allk, .25), 0), f(q(allk, .75), 0), f(mean(allk), 1)))
o.append('| 전 마을 합침 | %d | %s | %s | %s | %s |' % (len(pk), f(q(pk, .5), 0), f(q(pk, .25), 0), f(q(pk, .75), 0), f(mean(pk), 1)))
o.append('')
o.append('## 6. 호출 자리 → 줄 대응(곳간 낱개 쓰기 · 마을 날 평균 하루치 단위 합)\n')
agg = {}
for nm, (rows, ks) in per.items(): pass
sg = {}; npc = 0
for day in rec['days']:
    for L in day['V']['L']:
        if not L or not (L['pC'] > 0): continue
        npc += 1
        for k, v in L['sg'].items(): sg[int(k)] = sg.get(int(k), 0) + v / L['pC']
o.append('| 호출 자리 | 부호 | 줄 | 날치/마을·날 |'); o.append('|---|---|---|---|')
for k in sorted(sg, key=lambda z: -abs(sg[z]))[:30]:
    o.append('| %s | %s | %s | %s |' % (SIGS[k // 2], '+' if k % 2 == 0 else '−', CAT[k // 2], f(sg[k] / npc, 3)))
o.append('')
# 판정
nb = [v for v in NAMES if v in M and M[v]['bias'] < -0.05]
o.append('## 판정\n')
cnt = {}
for nm, first, over in verdict:
    if nm == '가운데': continue
    cnt[nm] = first
o.append('- 치우침 있는 마을(−0.05 밑) %d: %s' % (len(nb), ' · '.join('%s %s' % (v, f(M[v]['bias'])) for v in nb)))
o.append('- 절반을 대는 줄 수(1 · 2 · 3 줄 · 못 댐): ' + ' · '.join('%s=%s' % (k, v if v else '못 댐') for k, v in cnt.items()))
o.append('- 판정(손으로 적음): 치우침의 거의 전부(가운데 94 %, 일곱 중 여섯 96 ~ 100 %)가 **순 비농사 흐름** 한 덩이다 · 밭 · 먹음 · 썩음 · 식량환산 값 · 못 먹은 몫은 합쳐도 6 % 밑. 갈래로는 **장부가 아예 안 세는 나간 것**(캐러밴 정산에서 나간 짐 + 거래 걸음 + 생계 소비) 합이 일곱 마을 모두 치우침의 94 ~ 152 %(가운데 123 %) — 한 묶음이 절반을 넘게 댄다(셋 가운데 가장 큰 단일 줄은 나간 짐 · 거래 걸음 · 생계가 마을마다 갈린다).')
o.append('- 들어온 쪽은 거의 상쇄된다: 철 없는 흐름(실제 생산 − 예상)과 길 위의 짐(실제 − 예상)이 서로 반대 부호로 크다(농촌14 −0.57 ↔ +0.47). 곧 장부 예상 ⓑ+ⓒ 와 실제 들어온 쪽의 순차는 작고(가운데 0.09), 빠지는 것이 치우침이다.')
o.append('- 주의 1: 이 판은 365날 = 장부의 첫 해라 이력이 한 해 안 돼 ⓑ 가 (가) 흐름 식(일 넷 × 철 배수 · 나간 것을 안 셈)이다. 한 해 뒤 ⓑ 는 지난 한 해 같은 날 실제 든 순 흐름(나간 것 포함)을 읽으므로 치우침이 줄 수 있다 — T1645 의 730날 판 치우침(−0.2 ~ −2.1)과 견줄 때 이 점을 본다.')
o.append('- 주의 2: 이번 판에서는 광산2 −0.28 · 농촌11 −0.43 도 음수다(T1645 에서는 0 근처 · 첫 60날은 +0.05). 치우침 작은 둘의 차이 = 길 위의 짐을 사 오는 마을이 아니라 나가는 짐이 적다(나간 짐 −0.12 ↔ −0.55 · 거래 걸음 −0.22 ↔ −0.46) · 철 없는 흐름 실제 생산이 예상과 같다(−0.03 ↔ −0.57).')
o.append('- 주의 3: 호출 자리 → 줄은 `economy-sim.js` · `economy-sim-v2.js` 의 호출 함수 이름으로 가름(6절). 세금 · 조공 · 군량으로 곳간에서 빠지는 호출 자리는 이 판 365날에 −0.002 날치/날 밑이라 "그 밖" 줄이 0 이다. k 는 t1619NeedFood 가 그날 실제로 불린 날만 있다(전 마을 8,847 / 18,508).')
open(OUT, 'w').write('\n'.join(o) + '\n')
print('ok', OUT, len(M))
