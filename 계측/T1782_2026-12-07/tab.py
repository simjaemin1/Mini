# T1782 표 — 들여옴 길 · 다섯 마을 끊긴 까닭 · 마을-해 받은 값 ↔ 치른 값 · 철 흔들림
#   python3 -I tab.py  (판 /tmp/t1782/r-margx-{s}.obs.json · 같은 세계 대조 /tmp/t1780/r-margx-{s}.obs.json)
import json, collections as C
S = ['1020', '7', '505']
FIVE = [('1020', '농촌18', 237), ('1020', '농촌9', 332), ('1020', '농촌8', 357), ('7', '농촌18', 317), ('505', '농촌14', 348)]
def L(s, d='/tmp/t1782'):
    J = json.load(open(f'{d}/r-margx-{s}.obs.json')); return J, {k: i for i, k in enumerate(J['cols'])}
def season(d): return ['봄', '여름', '가을', '겨울'][min(3, ((d - 1) % 365) // 90)]
J = {}; c = None
print('## 0. 같은 세계(마을-날 줄 · T1780 margx 판의 칸과 글자 같음)\n')
for s in S:
    J[s], c = L(s); B = json.load(open(f'/tmp/t1780/r-margx-{s}.obs.json')); n = len(B['cols'])
    d = sum(1 for x, y in zip(J[s]['rows'], B['rows']) if x[:n] != y[:n])
    print(f'- {s}: 줄 {len(J[s]["rows"])} / {len(B["rows"])} · 다른 줄 {d} · 굶어 죽음 {len(J[s]["deaths"])} / {len(B["deaths"])} · foodImported 끝 합 {J[s]["meta"].get("fiTot", 0):.0f} · 오류 {J[s]["meta"].get("err") or J[s]["meta"].get("err2") or J[s]["meta"].get("err3")}')
g = lambda r, k: r[c[k]] or 0
print('\n## 1. 길별 양(800날 · 식량 환산)\n')
print('| 시드 | ㉠ 제 캐러밴 귀환 짐 · 주식 4종(foodImported 에 잡힘) | ㉡ 제 캐러밴 귀환 짐 · 채집 먹을 것(안 잡힘) | ㉢ 찾아온 캐러밴이 판 먹을 것(안 잡힘) | ㉠ ÷ 합 | 정산 수 · 먹을 것 받은 정산 | 위기 정산 가운데 먹을 것 못 받음 |')
print('|---|---|---|---|---|---|---|')
for s in S:
    R = J[s]['rows']; a = sum(g(r, 'trArrS') for r in R); fe = sum(g(r, 'trArrFE') for r in R); i = sum(g(r, 'trInFE') for r in R)
    # ㉠ 식량 환산은 귀환 FE 가운데 주식 몫 — 주식 양 × 환산은 줄에 없으니 FE 전체에서 채집 몫을 갈라 낸다(채집 몫 = FE − 주식 양 · 주식 환산 ≈ 1)
    st = sum(g(r, 'trSet') for r in R); sf = sum(g(r, 'trSetFood') for r in R); ns = sum(g(r, 'trNoSel') for r in R)
    print(f'| {s} | {a:,.0f} | {fe - a:,.0f} | {i:,.0f} | {a / max(1, fe + i):.2f} | {st:,.0f} · {sf:,.0f} | {ns:,.0f} |')
vi = lambda s, nm: J[s]['vill'].index(nm)
print('\n## 2. 다섯 마을 — 굶기 120날 앞부터 10날 줄\n')
print('들여옴 = 제 귀환 짐 먹을 것(식량 환산 · 하루 평균) · 떠남 = 그 10날 떠난 캐러밴(먹을 것 받으러 · 전체) · 정산 = 장에서 판 수(먹을 것 받음 · 위기인데 못 받음) · 낼 것 = 수출 후보 값(식량 아님 · 제 값표 · 10날 평균) · 곳간 값 = 식량 아닌 곳간 값 · 치름 · 받음 = 정산의 제 값표 값 · 위기 = surplusEMA.food < 0 날 수 · 놂 = _idleFrac 평균 · 생산 값 = 식량 아닌 그날 생산 × 제 값표(하루 평균)\n')
FALL = {}
for s, nm, d0 in FIVE:
    R = [r for r in J[s]['rows'] if r[c['vi']] == vi(s, nm)]; byd = {r[c['d']]: r for r in R}
    print(f'### {s} {nm} — 굶기 시작 {d0}\n')
    print('| 날 | 사람 | 들여옴/날 | 떠남(먹을 것) | 정산(먹을 것 · 못 받음) | 낼 것 값 | 곳간 값 | 생산 값/날 | 치름 · 받음(제 값) | 금고 _cash | 위기 날 | 놂 | 바쁜 상인 |')
    print('|---|---|---|---|---|---|---|---|---|---|---|---|---|')
    bins = []
    for b0 in range(d0 - 120, d0 + 30, 10):
        rr = [byd[d] for d in range(b0, b0 + 10) if d in byd]
        if not rr: continue
        sm = lambda k: sum(g(r, k) for r in rr); mn = lambda k: sm(k) / len(rr)
        imp = sm('trArrFE') / len(rr); bins.append((b0, imp, rr))
        print(f'| {b0}~{b0 + 9} | {rr[-1][c["N1"]]} | {imp:.1f} | {sm("trDep"):.0f}({sm("trDepFood"):.0f}) | {sm("trSet"):.0f}({sm("trSetFood"):.0f} · {sm("trNoSel"):.0f}) | {mn("trExpV"):.1f} | {mn("trStockV"):.0f} | {mn("trProdV"):.1f} | {sm("trPayVh"):.0f} · {sm("trRecVh"):.0f} | {rr[-1][c["trCash"]] or 0:.0f} | {sm("trCrisis"):.0f} | {mn("trIdle"):.2f} | {mn("trTrading"):.1f} |')
    FALL[(s, nm)] = bins
    print()

def gv(s, nm, d1, d2):   # [d1, d2) 를 덮는 10날 묶음(날 ÷ 10)의 치른 짐(제 값) · 받은 짐(양)
    G = J[s]['meta'].get('gv', {}); i = vi(s, nm); tot = C.Counter(); got = C.Counter()
    for b in range((d1 // 10) * 10, d2, 10):
        for k, x in G.get(f'{i}|{b}', {}).items(): (got if k.startswith('<') else tot)[k.lstrip('<')] += x
    T = sum(tot.values()) or 1
    return ' · '.join(f'{k} {v / T:.0%}' for k, v in tot.most_common(3)) + ' ⇒ ' + ' · '.join(f'{k} {v:.0f}' for k, v in got.most_common(4))
print('## 3. 다섯 마을 — 큰 들여옴 30날 ↔ 굶기 앞 30날\n')
print('A = 굶기 120날 앞 ~ 굶기 사이에서 들여옴이 가장 컸던 30날 · B = 굶기 바로 앞 30날. 정산당 먹을 것 = 먹을 것을 받은 정산 하나가 실어 온 식량 환산(제 귀환 짐 ÷ 먹을 것 정산).\n')
print('| 마을 | 창 | 들여옴/날 | 떠남 | 정산 · 먹을 것 받음 · 위기인데 못 받음 | 정산당 먹을 것 | 낼 것 값(평균) | 생산 값/날 | 치름 · 받음(제 값) | 치른 짐(제 값 몫) ⇒ 받은 짐(양) |')
print('|---|---|---|---|---|---|---|---|---|---|')
CUT = {}
for s, nm, d0 in FIVE:
    R = {r[c['d']]: r for r in J[s]['rows'] if r[c['vi']] == vi(s, nm)}
    W = lambda d1: [R[d] for d in range(d1, d1 + 30) if d in R]
    sm = lambda rr, k: sum(g(r, k) for r in rr)
    best = max(range(d0 - 120, d0 - 29), key=lambda d1: sm(W(d1), 'trArrFE'))
    out = []
    for tag, d1 in (('A', best), ('B', d0 - 30)):
        rr = W(d1); n = max(1, len(rr)); sf = sm(rr, 'trSetFood')
        out.append(dict(imp=sm(rr, 'trArrFE') / n, dep=sm(rr, 'trDep'), set=sm(rr, 'trSet'), sf=sf, ns=sm(rr, 'trNoSel'), per=sm(rr, 'trRecFE') / max(1, sf), ev=sm(rr, 'trExpV') / n, pv=sm(rr, 'trProdV') / n))
        o = out[-1]
        print(f"| {s} {nm} | {tag} {d1}~{d1+29} | {o['imp']:.1f} | {o['dep']:.0f} | {o['set']:.0f} · {o['sf']:.0f} · {o['ns']:.0f} | {o['per']:.0f} | {o['ev']:.0f} | {o['pv']:.0f} | {sm(rr,'trPayVh'):,.0f} · {sm(rr,'trRecVh'):,.0f} | {gv(s, nm, d1, d1 + 30)} |")
    CUT[(s, nm)] = out
print()
# 마을-해 표
print('## 4. 마을-해 — 들여옴 ÷ 먹은 양 상위 10(세 시드 · 해 1 = 날 1~365 · 해 2 = 366~730)\n')
print('받은 양 = 제 귀환 짐 먹을 것(식량 환산) · 받은 값 · 치른 값 = 정산 때 제 마을 값표(`pricesFrom`) · 받은 값 ÷ 치른 값 · 철별 들여옴 ÷ 사람(하루 평균) · 철별 식량 아닌 생산 값 ÷ 사람(하루)\n')
print('| 시드 · 마을 · 해 | 들여옴 ÷ 먹은 | 받은 양 | 받은 값 | 치른 값 | 받은 ÷ 치른 | 들여옴/사람 봄 · 여름 · 가을 · 겨울 | 철 흔들림(큰 ÷ 작은) | 생산 값/사람 봄 · 여름 · 가을 · 겨울 |')
print('|---|---|---|---|---|---|---|---|---|')
VY = []
for s in S:
    agg = C.defaultdict(lambda: C.defaultdict(float))
    for r in J[s]['rows']:
        d = r[c['d']]; y = 1 if d <= 365 else 2 if d <= 730 else 0
        if not y: continue
        k = (s, J[s]['vill'][r[c['vi']]], y); A = agg[k]; se = season(d)
        A['imp'] += g(r, 'trArrFE'); A['eat'] += g(r, 'eaten'); A['recV'] += g(r, 'trRecVh'); A['payV'] += g(r, 'trPayVh')
        A['imp_' + se] += g(r, 'trArrFE'); A['np_' + se] += r[c['N0']] or 0; A['pv_' + se] += g(r, 'trProdV')
    for k, A in agg.items(): VY.append((k, A))
VY.sort(key=lambda x: -(x[1]['imp'] / max(1, x[1]['eat'])))
SE = ['봄', '여름', '가을', '겨울']
for k, A in VY[:10]:
    per = [A['imp_' + x] / max(1, A['np_' + x]) for x in SE]; pv = [A['pv_' + x] / max(1, A['np_' + x]) for x in SE]
    pos = [x for x in per if x > 0]; sw = (max(per) / min(per)) if min(per) > 0 else float('inf')
    print(f"| {k[0]} {k[1]} 해 {k[2]} | {A['imp']/max(1,A['eat']):.2f} | {A['imp']:,.0f} | {A['recV']:,.0f} | {A['payV']:,.0f} | {A['recV']/max(1e-9,A['payV']):.1f} | {' · '.join(f'{x:.2f}' for x in per)} | {sw:.1f} | {' · '.join(f'{x:.2f}' for x in pv)} |")
print()
print('## 5. 세계 합(세 시드 · 해 1 · 해 2)\n')
print('| 시드 · 해 | 받은 양 | 받은 값 | 치른 값 | 받은 ÷ 치른 | 들여옴 ÷ 먹은 | 들여옴/사람 봄 · 여름 · 가을 · 겨울 |')
print('|---|---|---|---|---|---|---|')
for s in S:
    for y in (1, 2):
        T = C.defaultdict(float)
        for (k, A) in VY:
            if k[0] == s and k[2] == y:
                for kk, x in A.items(): T[kk] += x
        per = [T['imp_' + x] / max(1, T['np_' + x]) for x in SE]
        print(f"| {s} 해 {y} | {T['imp']:,.0f} | {T['recV']:,.0f} | {T['payV']:,.0f} | {T['recV']/max(1e-9,T['payV']):.1f} | {T['imp']/max(1,T['eat']):.3f} | {' · '.join(f'{x:.2f}' for x in per)} |")
