# T2029 표: python3 tab29.py <이름> <탐침 jsonl> <t1924 jsonl> <날0> <날,…>   — 끔 · 켬 한 줄씩
import json, sys
name, probe, obs, d0 = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]); days = [int(x) for x in sys.argv[5].split(',')]
P = {}
for l in open(probe):
    try: o = json.loads(l)
    except Exception: continue
    if 'homes' in o: P[o['d']] = o
cum = {}; acc = [0, 0, 0.0, 0, 0]   # 사냥꾼-날 · 잡음(hGot 날마다) · 든 고기(meatIn 날마다) · 굶어 죽음 · 죽음(fd · dead 는 판 · 마디 안 누계 → 날 차, 줄면 마디가 새로 섬)
prev = {}
for l in sorted(open(obs), key=lambda l: json.loads(l)['d']):
    o = json.loads(l); d = o['d']
    for r in o.get('rows') or []:
        k = r['n']; fd, dd = r.get('fd') or 0, r.get('dead') or 0; pf, pd = prev.get(k, (0, 0)); prev[k] = (fd, dd)
        if d <= d0: continue
        acc[0] += r.get('h') or 0; acc[1] += r.get('hGot') or 0; acc[2] += r.get('meatIn') or 0
        acc[3] += fd - pf if fd >= pf else fd; acc[4] += dd - pd if dd >= pd else dd
    if d > d0: cum[d] = list(acc)
s0 = P.get(d0) or P.get(min(P)) ; st0 = s0['body']['w']['st']
for d in days:
    o = P.get(d)
    if not o: print(name, d, '탐침 없음'); continue
    w = o['body']['w']; st = w['st']; H = o['homes']
    empty = sum(1 for v in H.values() if v[0] == 0 and v[2] > 0)
    c = cum.get(d) or cum.get(max(k for k in cum if k <= d))
    print(f"| {name} | {d} | {empty}/{sum(1 for v in H.values() if v[2] > 0)} | {w['alive']} | {(st.get('re29') or 0) - (st0.get('re29') or 0)} · 닿음 {st['arrive'] - st0['arrive']} | {st['died']['hunt'] - st0['died']['hunt']} | {c[0]} | {c[1]} | {c[2]:.1f} | {o['pop']} | {c[3]} |")
