# T1934 장부 표 — S16 밭 세계 판(`obs-k825.tgz` 날 1~825 · `obs-k1095-base.tgz` 날 781~1,095)의 `t1331-ledger-probe` 줄로(판 0)
#   python3 ledger34.py <k825 k.probe.jsonl> <k1095 k.probe.jsonl>
import json, sys
R = {}
for f in sys.argv[1:3]:
    for l in open(f):
        o = json.loads(l); R[o['d']] = o          # 뒤 파일(781~)이 겹친 날을 덮는다
ds = sorted(R)
def W(o): return o['body']['w']
base = {v[0]: v[9] for v in R[1]['vil']}         # 날 1 land.game(= 무리터 base × 1)
def row(d):
    o = R[d]; w = W(o); st = w['st']; di = st['died']
    emp = sum(1 for v in o['vil'] if base.get(v[0]) and v[9] is not None and v[9] / base[v[0]] < 0.02)
    return dict(d=d, alive=w['alive'], by=w['by'], born=st['born'], hunt=di['hunt'], starve=di['starve'], old=di['old'], pred=di['pred'], seen=di['seen'],
                inn=st['in'], out=st['out'], walkers=st['walkers'], arrive=st['arrive'], cells=w['cells'], habs=w['habs'], hunters=o['hunters'], pop=o['pop'], meat=o['meat'], emp=emp)
cuts = [1] + list(range(50, 1051, 50)) + [1094]
print('| 날 | 살아 있는 몸 | 사슴 · 멧돼지 · 토끼 | 난 몸(덩이) | 죽은 몸 사냥(덩이) | 굶음 · 늙음 · 포식 · 보임(누계) | 서식 칸 | 빈 무리터(land.game < 2 % · /51) | econ 사냥꾼(그날) | 사냥꾼-날(덩이) | 든 고기 econ(덩이 합) | 사람 |')
print('|---|---|---|---|---|---|---|---|---|---|---|---|')
prev = None
for d in cuts:
    if d not in R: continue
    r = row(d)
    if prev:
        hd = sum(R[x]['hunters'] for x in ds if prev['d'] < x <= d); meat = sum(R[x]['meat'] for x in ds if prev['d'] < x <= d)
        b, h = r['born'] - prev['born'], r['hunt'] - prev['hunt']
    else: hd = meat = b = h = 0
    by = r['by']
    print(f"| {d} | {r['alive']} | {by.get('deer',0)} · {by.get('wild_boar',0)} · {by.get('arctic_hare',0)} | {b} | {h} | {r['starve']} · {r['old']} · {r['pred']} · {r['seen']} | {r['cells']} | {r['emp']} | {r['hunters']} | {hd} | {meat:.0f} | {r['pop']} |")
    prev = r
L = row(1094); print(f"\n합(날 1 → 1,094): 처음 {W(R[1])['st']['start']} · 난 {L['born']} · 죽음 사냥 {L['hunt']} · 굶음 {L['starve']} · 늙음 {L['old']} · 포식 {L['pred']} · 보임 {L['seen']} · 들어옴 {L['inn']} · 나감 {L['out']} · 옮겨 걸은 몸 {L['walkers']} · 닿음 {L['arrive']} · 끝 {L['alive']}")
# 버티는 때(날 100 ~ 450)
a, b = row(100), row(450)
hd = sum(R[x]['hunters'] for x in ds if 100 < x <= 450); meat = sum(R[x]['meat'] for x in ds if 100 < x <= 450); pop = sum(R[x]['pop'] for x in ds if 100 < x <= 450)
print(f"버티는 때 날 100 → 450: 몸 {a['alive']} → {b['alive']} · 난 {b['born']-a['born']}({(b['born']-a['born'])/350:.2f}/날) · 사냥 죽음 {b['hunt']-a['hunt']}({(b['hunt']-a['hunt'])/350:.3f}/날) · econ 사냥꾼 평균 {hd/350:.1f} · 든 고기 {meat:.1f}(하루 {meat/350:.3f}) · 사람-날 {pop} → 고기 몫 {meat/pop*100:.3f} %")
