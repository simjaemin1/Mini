# T1765 덧붙임 — 한 마을 날 줄(굶기 90날 앞부터 · 새 판 0) · python3 v18.py <obs.json> <마을 이름>
import json, sys
J = json.load(open(sys.argv[1])); c = {x: i for i, x in enumerate(J['cols'])}; vi = J['vill'].index(sys.argv[2])
L = sorted([r for r in J['rows'] if r[c['vi']] == vi], key=lambda r: r[c['d']])
S = next(r[c['d']] for r in L if (r[c['starveN']] or 0) > 0)
dd = [x for x in J['deaths'] if x[1] == vi]
print(f"# {sys.argv[2]} — 굶기 시작 날 {S} · 굶어 죽음 {len(dd)}(날 {min(x[0] for x in dd)} ~ {max(x[0] for x in dd)})\n")
print('| 날 | 사람 | 쓴 K | 자리 · 생산 · 땔감 | 묶은 칸 | 곳간 날치 | 식량 흐름 ÷ 사람(7날) | 출생 | 로지스틱 · 건강 · 행복 · 위신 · dP | 집 문 | 굶는 사람 |')
print('|---|---|---|---|---|---|---|---|---|---|---|')
W = [r for r in L if S - 90 <= r[c['d']] <= S + 20]
pf = []
lastB = None
for r in L:
    if r[c['d']] <= S and (r[c['born']] or 0) > 0: lastB = r[c['d']]
for i, r in enumerate(W):
    N = max(1, r[c['N0']]); pf.append(((r[c['prodFE']] or 0) + (r[c['impFE']] or 0) - (r[c['expFE']] or 0)) / N)
    m7 = sum(pf[-7:]) / len(pf[-7:])
    ks = {'자리': r[c['slot']], '생산': r[c['prod']], '땔감': r[c['fuel']]}; kb = min(ks, key=ks.get)
    if (r[c['d']] - S) % 5 and not (r[c['born']] or 0) and r[c['d']] != S: continue
    print(f"| {r[c['d']]}{' ◀굶음' if r[c['d']] == S else ''} | {r[c['N0']]} | {r[c['K']]} | {r[c['slot']]} · {r[c['prod']]} · {r[c['fuel']]} | {kb} | {(r[c['FE']] or 0) / N:.1f} | {m7:.2f} | {r[c['born']]} | {r[c['logi']]} · {r[c['health']]} · {r[c['happy']]} · {r[c['prest']]} · {r[c['dP']]} | {r[c['gated']]} | {r[c['starveN']]} |")
print(f"\n굶기 앞 마지막 출생 날 {lastB} · 굶기 시작 {S} — {'출생이 먼저 멎음' if lastB is not None and lastB < S else '굶기 시작 날까지 출생'} ({S - lastB if lastB else '—'}날 앞)")
