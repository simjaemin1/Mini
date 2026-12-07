# 끊는 규칙(100날 덩이 큰 날 > 20 · 굶어 죽음 > 100) 걸린 첫 덩이의 나쁜 마을 셋 날 줄 — python3 -I cut.py <obs> [줄 수]
import json, sys, collections as C
J = json.load(open(sys.argv[1])); c = {x: i for i, x in enumerate(J['cols'])}; R = J['rows']; d0 = min(r[c['d']] for r in R)
nm = lambda i: (J['vill'][i]['name'] if isinstance(J['vill'][i], dict) else J['vill'][i])
for b in range(0, 10):
    a, z = d0 + 100 * b, d0 + 100 * b + 99; B = [r for r in R if a <= r[c['d']] <= z]
    if not B: break
    big = C.Counter(r[c['vi']] for r in B if r[c['walkOut']] > 0 and r[c['walkOut']] > r[c['N0']] / 10)
    dd = sum(1 for x in J['deaths'] if a <= x[0] <= z)
    if sum(big.values()) > 20 or dd > 100:
        print(f'## 첫 걸린 덩이 날 {a}–{z} · 큰 날 {sum(big.values())} · 굶어 죽음 {dd}')
        for v, n in big.most_common(3):
            print(f'\n### {nm(v)} — 큰 날 {n}\n\n| 날 | 사람 앞 | 출생 | 떠남 | 닿음 | 곳간 날(FE/N) | q* | 거둠 FE | 들여옴 FE | 식량 일꾼 · 자리 | 침상 | 직업 바꿈 |\n|---|---|---|---|---|---|---|---|---|---|---|---|')
            L = [r for r in B if r[c['vi']] == v and (r[c['walkOut']] or r[c['walkIn']] or r[c['born']])]
            for r in L[:int(sys.argv[2]) if len(sys.argv) > 2 else 25]:
                bd = r[c['beds']] if r[c['beds']] == r[c['beds']] and r[c['beds']] is not None else r[c['housing']]
                print(f"| {r[c['d']]} | {r[c['N0']]} | {r[c['born']]} | {r[c['walkOut']]} | {r[c['walkIn']]} | {r[c['FE']] / max(1, r[c['N0']]):.1f} | {r[c['q1641']]:.2f} | {r[c['prodFE']]:.0f} | {r[c['impFE']]:.0f} | {r[c['cntF']]} · {r[c['capF']]} | {bd} | {r[c['jobMv']]} |")
        break
