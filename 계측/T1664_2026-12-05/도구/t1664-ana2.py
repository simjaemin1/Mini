# T1664 둘째해 — 뜻밖의 차(x)를 줄로 가른 치우침 표 · 계측기 t1664-probe.js 의 probe.json 위에서
#   python3 -I t1664-ana.py <raw 폴더(NEW_1020/probe.json)> <표 출력 .md>
#   날마다 마을마다: lhs = (곳간 차 dS − 못 먹은 몫 gap − 예상 pN) = 뜻밖의 차(금액) · Δx = lhs ÷ pC(그 날 하루치).
#   줄 = 실제 − 예상: 밭 거둠(farm − pF) · 철 없는 흐름(addProduce 들어온 몫 − 밭 거둠 − pNf) · 길 위의 짐(캐러밴 들어온 몫 − pCv) · 먹은 것(−eatSig + C) ·
#        썩음(−rotSig + pRot) · 장부가 안 세는 것(그 밖 곳간 들고 남 = 나간 짐 · 시장 팔기 · 생계 소비 · …) · 식량환산 값 바뀜(val) · 못 먹은 몫(−gap).
#   곳간 낱개 차는 호출 자리별 Proxy 로 셈(sigs) — 줄의 합 + val = dS 라 대수 잔차는 구조상 0 · 진짜 검사는 Σ줄 ÷ pC ↔ 장부 x 의 날 차(Δx 반올림 포함).
import sys, os, json, re, statistics as st
RAW, OUT = sys.argv[1], sys.argv[2]
NAMES = ['농촌9', '농촌14', '광산2', '농촌11', '농촌10', '농촌18', '농촌20']
NOBIAS = ['광산2', '농촌11']
rec = json.load(open(RAW))  # RAW = probe.json 경로(730날 판)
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


mean = lambda a: sum(a) / len(a) if a else float('nan')
def q(a, p):
    a = sorted(a)
    if not a: return float('nan')
    i = (len(a) - 1) * p; lo = int(i); hi = min(lo + 1, len(a) - 1); return a[lo] + (a[hi] - a[lo]) * (i - lo)
f = lambda x, p=2: '–' if x != x else '%.*f' % (p, x)

def build(y0, y1):
    M = {}
    for j, nm in enumerate(VIL):
        rows = []; ks = []; prevx = None; prevd = None
        for day in rec['days']:
            V = day['V']; L = V['L'][j]; x = V['x'][j]; dd = V['d'][j]
            inyr = y0 <= day['d'] < y1
            if inyr and V['k'][j] is not None: ks.append(V['k'][j])
            if L is None or not (L['pC'] > 0) or not inyr: prevx, prevd = x, dd; continue
            d = day_lines(L); pC = L['pC']
            r = {k: d[k] / pC for k in LINES}
            r['bias'] = d['_lhs'] / pC; r['res'] = d['_res'] / pC
            r['nfnet'] = sum(r[k] for k in ['flow', 'road_in', 'trade_out', 'step_out', 'subs_out', 'other_out', 'other_in'])
            r['act'] = [a / pC for a in d['_act']]; r['pr'] = [a / pC for a in d['_pr']]
            rows.append(r); prevx, prevd = x, dd
        if len(rows) < 30: continue
        m = {k: mean([r[k] for r in rows]) for k in LINES + ['bias', 'res', 'nfnet']}
        m['act'] = [mean([r['act'][i] for r in rows]) for i in range(7)]; m['pr'] = [mean([r['pr'][i] for r in rows]) for i in range(3)]
        m['n'] = len(rows); m['k'] = ks; m['maxres'] = max(abs(r['res']) for r in rows)
        # 거래 한 쌍: 나간 짐(정산 + 걸음) ↔ 들어온 짐(길 위 들어온 몫)
        m['t_out'] = m['trade_out'] + m['step_out']; m['t_in'] = m['act'][2]; m['t_net'] = m['t_out'] + m['t_in']
        M[nm] = m
    return M
YL = int(sys.argv[3]) if len(sys.argv) > 3 else 365
Y = {1: build(0, YL), 2: build(YL, 2 * YL)}
KEYS = LINES + ['bias', 'nfnet', 't_out', 't_in', 't_net']
def medof(M): return {k: (st.median([M[v][k] for v in M]) if M else float('nan')) for k in KEYS}
MED = {y: medof(Y[y]) for y in Y}
def get(y, nm): return Y[y][nm] if nm == 'cow' else (Y[y].get(nm) if nm in Y[y] else MED[y])

def top(m, nlines=3):
    b = m['bias']
    same = sorted([k for k in LINES if m[k] * b > 0], key=lambda k: -abs(m[k]))
    cum, out = 0.0, []
    for k in same[:nlines]:
        cum += m[k] / b if b else 0; out.append((k, m[k] / b if b else float('nan'), cum))
    return out
ROWS = NAMES + ['가운데']
def row(y, nm): return Y[y][nm] if nm in Y[y] else MED[y]
SH = lambda k: LN[k].split('(')[0]

o = []
o.append('# T1664 둘째해 — 앞날 장부 치우침 표를 첫해(0~364날) · 둘째해(365~729날)로 가른 것 (시드 1020 × 730날 · T1619 켬 · 제품 코드 0)\n')
o.append('단위·줄 정의는 치우침표.md 와 같다: 날치/날 = 곳간 차 금액 ÷ 그 날 하루치 pC · 줄 = 실제 − 예상 · 치우침 = 줄의 합. 둘째해에는 장부 ⓑ(철 없는 흐름 예상)가 지난 한 해 같은 날의 실제 순 흐름을 읽는다(나간 것 포함). 가운데 = 마을마다 해 평균을 낸 뒤 전 마을 가운데값.\n')
for y in (1, 2):
    o.append('마을 수 %d (해 %d) · 마을 날 %d · 줄 합 ↔ 곳간 차 잔차 최대 %.2e' % (len(Y[y]), y, sum(m['n'] for m in Y[y].values()), max(m['maxres'] for m in Y[y].values())))
o.append('')
o.append('## 1. 치우침 — 해 1 ↔ 해 2 (날치/날)\n')
o.append('| 마을 | 해1 치우침 | 해2 치우침 | 해2 − 해1 | 해2/해1 |'); o.append('|---|---|---|---|---|')
for nm in ROWS:
    a = row(1, nm)['bias']; b = row(2, nm)['bias']
    o.append('| %s | %s | **%s** | %s | %s |' % (nm, f(a), f(b), f(b - a), ('%.0f %%' % (100 * b / a)) if a else '–'))
o.append('')
o.append('## 2. 줄 전체 (날치/날 · 날 평균) — 해마다\n')
o.append('| 마을 | 해 | 치우침 | ' + ' | '.join(SH(k) for k in LINES) + ' |'); o.append('|' + '---|' * (len(LINES) + 3))
for nm in ROWS:
    for y in (1, 2):
        m = row(y, nm)
        o.append('| %s | %d | **%s** | ' % (nm, y, f(m['bias'])) + ' | '.join(f(m[k]) for k in LINES) + ' |')
o.append('')
o.append('## 3. 해2 치우침에 같은 부호로 더하는 줄 — 크기 순 · 몫 (해1 같은 표 옆에)\n')
o.append('| 마을 | 해 | 치우침 | 1위 줄 (몫) | 2위 줄 (몫) | 3위 줄 (몫) | 3줄 누적 |'); o.append('|---|---|---|---|---|---|---|')
for nm in ROWS:
    for y in (2, 1):
        m = row(y, nm); t = top(m); cells = ['%s (%.0f %%)' % (SH(k), s * 100) for k, s, c in t] + ['–'] * (3 - len(t))
        o.append('| %s | %d | %s | %s | %s | %s | %.0f %% |' % (nm, y, f(m['bias']), cells[0], cells[1], cells[2], (t[-1][2] * 100) if t else float('nan')))
o.append('')
o.append('## 4. 해2 치우침 줄 묶음 몫 — 밭 · 순 비농사 흐름 · 먹음 · 썩음 · 값 · 못 먹은 몫\n')
o.append('| 마을 | 해 | 치우침 | 밭 | 순 비농사 흐름 | 먹음 | 썩음 | 값 | 못 먹은 몫 | 순 비농사 흐름의 몫 |'); o.append('|---|---|---|---|---|---|---|---|---|---|')
for nm in ROWS:
    for y in (1, 2):
        m = row(y, nm)
        o.append('| %s | %d | %s | %s | %s | %s | %s | %s | %s | %.0f %% |' % (nm, y, f(m['bias']), f(m['field']), f(m['nfnet']), f(m['eat']), f(m['rot']), f(m['val'], 3), f(m['gap']), 100 * m['nfnet'] / m['bias'] if m['bias'] else float('nan')))
o.append('')
o.append('## 5. ① 거래는 맞바꿈 — 나간 짐(캐러밴 정산 + 시장 거래 걸음) ↔ 그 값으로 들어온 짐(길 위 들어온 몫) (날치/날)\n')
o.append('| 마을 | 해 | 나간 짐(정산) | 거래 걸음 | 나간 합 | 들어온 짐 | **순(들어온 + 나간)** | 순 ÷ 나간 합 | 해 치우침 | 순 ÷ 치우침 |'); o.append('|---|---|---|---|---|---|---|---|---|---|')
for nm in ROWS:
    for y in (1, 2):
        m = row(y, nm)
        o.append('| %s | %d | %s | %s | %s | %s | **%s** | %s | %s | %s |' % (nm, y, f(m['trade_out']), f(m['step_out']), f(m['t_out']), f(m['t_in']), f(m['t_net']), ('%.0f %%' % (100 * m['t_net'] / abs(m['t_out']))) if m['t_out'] else '–', f(m['bias']), ('%.0f %%' % (100 * m['t_net'] / m['bias'])) if m['bias'] else '–'))
o.append('')
o.append('## 6. ② 생계 소비(tickSubsistence) 해2 평균 (날치/날 · 음수 = 곳간에서 빠짐)\n')
o.append('| 마을 | 해1 | 해2 | 해2 몫(해2 치우침 중) |'); o.append('|---|---|---|---|')
for nm in ROWS:
    a = row(1, nm); b = row(2, nm)
    o.append('| %s | %s | **%s** | %s |' % (nm, f(a['subs_out'], 3), f(b['subs_out'], 3), ('%.0f %%' % (100 * b['subs_out'] / b['bias'])) if b['bias'] else '–'))
o.append('')
o.append('## 7. 앞날 걸음의 골 날 k — 해마다 (t19.k · 마을 날마다)\n')
o.append('| 마을 | 해 | 칸 수 | 가운데 | 1사분 | 3사분 | 평균 |'); o.append('|---|---|---|---|---|---|---|')
for y in (1, 2):
    allk = []
    for nm in NAMES:
        if nm not in Y[y]: continue
        ks = Y[y][nm]['k']; allk += ks
        o.append('| %s | %d | %d | %s | %s | %s | %s |' % (nm, y, len(ks), f(q(ks, .5), 0), f(q(ks, .25), 0), f(q(ks, .75), 0), f(mean(ks), 1)))
    o.append('| 고비 일곱 합침 | %d | %d | %s | %s | %s | %s |' % (y, len(allk), f(q(allk, .5), 0), f(q(allk, .25), 0), f(q(allk, .75), 0), f(mean(allk), 1)))
    pk = [k for v in Y[y].values() for k in v['k']]
    o.append('| 전 마을 합침 | %d | %d | %s | %s | %s | %s |' % (y, len(pk), f(q(pk, .5), 0), f(q(pk, .25), 0), f(q(pk, .75), 0), f(mean(pk), 1)))
o.append('')
o.append('## 판정 (자동 숫자 · 풀이는 보고에)\n')
for nm in ROWS:
    a = row(1, nm); b = row(2, nm)
    o.append('- %s: 치우침 %s → %s · 나간 합 %s → %s · 들어온 짐 %s → %s · 순 거래 %s → %s · 생계 %s → %s' % (nm, f(a['bias']), f(b['bias']), f(a['t_out']), f(b['t_out']), f(a['t_in']), f(b['t_in']), f(a['t_net']), f(b['t_net']), f(a['subs_out'], 3), f(b['subs_out'], 3)))
open(OUT, 'w').write('\n'.join(o) + '\n')
print('ok', OUT, len(Y[1]), len(Y[2]))
