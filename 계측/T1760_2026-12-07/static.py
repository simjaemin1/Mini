# T1760 ② 정적 표(새 판 0) — 관측기 원자료 → 세계 출생을 항으로 나눔 · "K < 사람인 마을-날"의 출생 몫 · 마을 갈래 · 해 1 / 그 뒤
#   python3 static.py <이름>=<obs.json> … > 정적.md
#   출생 몫 나눔: 출생이 난 마을-날마다 그날 양수인 항(로지스틱 · 기대 자연사 · 건강 · 행복 · 위신)의 크기 비로 그날 출생을 나눈다(음수 항은 몫 0)
#   K < 사람 = 관측 칸 K(그날 쓴 K) < 그날 앞 사람 N0 · 해 1 = 날 ≤ 365 (뜬 세계 판은 판 전체를 "그 뒤"로)
import json, sys, collections as C
T = ['logi', 'nat', 'health', 'happy', 'prest']; TN = ['로지스틱', '자연사 메움', '건강', '행복', '위신']
KIND = lambda n: next((k for k in ('농촌', '어촌', '임업', '광산') if n.startswith(k)), '그 밖')
out = []
H1 = '| 판 | 출생 해 1 · 그 뒤 | K < 사람 날 출생 몫 % 해 1 · 그 뒤 · 전체 | 항 몫 %(로지스틱 · 자연사 메움 · 건강 · 행복 · 위신) 전체 | K < 사람 날 출생의 항 몫 %(같은 차례) | 굶어 죽은 마을 출생 · 그 가운데 K < 사람 날 % |'
H2 = '| 판 | 갈래 | 출생 | K < 사람 날 출생 몫 % | 마을-날 가운데 K < 사람 % |'
r1, r2 = [H1, '|' + '---|' * 6], [H2, '|' + '---|' * 5]
res = {}
for a in sys.argv[1:]:
    name, f = a.split('=', 1)
    J = json.load(open(f)); c = {x: i for i, x in enumerate(J['cols'])}
    settled = name.startswith('뜬')
    dead = {x[1] for x in J.get('deaths', [])}
    B = C.Counter(); BK = C.Counter(); TT = C.Counter(); TK = C.Counter(); KB = C.Counter(); KBK = C.Counter(); KD = C.Counter(); KDK = C.Counter(); DB = DBK = 0
    for r in J['rows']:
        b = r[c['born']] or 0; N = r[c['N0']]; vi = r[c['vi']]; d = r[c['d']]
        if N <= 0: continue
        klt = (r[c['K']] or 0) < N; kd = KIND(J['vill'][vi]); KD[kd] += 1; KDK[kd] += klt
        if b <= 0: continue
        y = 'all' if settled else ('y1' if d <= 365 else 'y2')
        B[y] += b; BK[y] += b * klt; KB[kd] += b; KBK[kd] += b * klt
        if vi in dead: DB += b; DBK += b * klt
        p = [max(0, r[c[t]] or 0) for t in T]; s = sum(p)
        if s > 0:
            for t, x in zip(T, p): TT[t] += b * x / s; TK[t] += b * x / s * klt
    tot = sum(B.values()); totK = sum(BK.values())
    pc = lambda a, b: f'{100 * a / b:.1f}' if b else '—'
    sT = sum(TT.values()); sK = sum(TK.values())
    res[name] = dict(B=dict(B), BK=dict(BK), TT=dict(TT), TK=dict(TK), DB=DB, DBK=DBK)
    yb = f"{B['all']:,}" if settled else f"{B['y1']:,} · {B['y2']:,}"
    yk = f"— · {pc(BK['all'], B['all'])} · {pc(totK, tot)}" if settled else f"{pc(BK['y1'], B['y1'])} · {pc(BK['y2'], B['y2'])} · {pc(totK, tot)}"
    r1.append(f"| {name} | {yb} | {yk} | {' · '.join(pc(TT[t], sT) for t in T)} | {' · '.join(pc(TK[t], sK) for t in T)} | {DB:,} · {pc(DBK, DB)} |")
    for kd in ('농촌', '어촌', '임업', '광산', '그 밖'):
        if KD[kd]: r2.append(f"| {name} | {kd} | {KB[kd]:,} | {pc(KBK[kd], KB[kd])} | {pc(KDK[kd], KD[kd])} |")
json.dump(res, open('/tmp/t1760/static.json', 'w'), ensure_ascii=False)
print('\n'.join(['## 세계 출생 — 항 · K < 사람 날', ''] + r1 + ['', '## 마을 갈래', ''] + r2))
