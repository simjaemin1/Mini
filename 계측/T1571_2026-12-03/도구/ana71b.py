# T1571 갈래 판 넷(출생 곳간 문 T1297+T1306 끔↔켬 · 흔들림 날 100 짝) — 짝표 꼴 한 줄씩 + 무너지는 마을 끝 인구 · 마을별 죽음
#   python3 ana71b.py [판 폴더] [태그 …]
import json, os, sys
R = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/runs1571'
TAGS = sys.argv[2:] or ['OFF_g', 'ON_g', 'OFF_n100', 'ON_n100']
WATCH = ['농촌11', '농촌15', '농촌18', '농촌12', '농촌2', '어촌16', '농촌21']
out = {}
for t in TAGS:
    d = os.path.join(R, t)
    try:
        J = json.load(open(os.path.join(d, f'{t}-42.json'))); P = json.load(open(os.path.join(d, 'probe.json')))
    except Exception as e:
        print(f'| {t} | 없음({type(e).__name__}) |'); continue
    names = J['names']; lr = J['rows'][-1]; last = P['days'][-1]
    assert P['vil'] == names, '마을 차례 다름'
    emp = [names[i] for i, n in enumerate(lr[1]) if n == 0]
    ep = {names[i]: lr[1][i] for i in range(len(names))}; dv = {names[i]: lr[3][i] for i in range(len(names))}
    y = [x for x in P['days'] if 200 <= x['d'] <= 400]
    lj = sum(sum(x['V']['lj']) for x in y) / max(1, len(y))
    m = dict(day=lr[0], pop=sum(lr[1]), dead=J['deadTot'], empty=emp, houses=sum(last['V']['hc']), ljLate=round(lj, 1),
             wood=round(sum(x or 0 for x in last['V']['w'])), food=round(sum(x or 0 for x in last['V']['f'])),
             watch={v: (ep[v], dv[v]) for v in WATCH})
    out[t] = m
    print(f"| {t} | 날 {m['day']} | 인구 {m['pop']:,} | 굶어 죽음 {m['dead']:,} | 빈 {len(emp)} ({' · '.join(emp)}) | 집 {m['houses']} | 나무꾼 200~400 {m['ljLate']} | 통나무 {m['wood']:,} | food {m['food']:,} | " + ' · '.join(f"{v} {a}/{b}" for v, (a, b) in m['watch'].items()) + ' |')
if len(sys.argv) <= 2:
    json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '표', 'out71b.json'), 'w'), ensure_ascii=False, indent=1)
