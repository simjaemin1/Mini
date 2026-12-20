# [T2282] 손님 한 시간 표 — T2261 tab61.py 꼴 + 처음 먹기(분) · 칸 차례 ①②③ 분 · 굶어 깎이는 동안 맨 윗말(덧)
import json, subprocess, sys, re, os
ARMS = sys.argv[1:]   # 이름=폴더
K = {}
def kc(items):
    need = [i for i in items if i not in K]
    if need:
        K.update(json.loads(subprocess.check_output(['node', '-e', "const K=require('./server/kcal');const o={};for(const a of process.argv.slice(1))o[a]=K.kcalOf(a)||0;console.log(JSON.stringify(o))"] + need, cwd='/home/user/Mini-fw')))
def segmin(segs, pred, endsec):
    t = 0
    for i, s in enumerate(segs):
        if pred(s.get('guide', '')):
            e = segs[i + 1]['start'] if i + 1 < len(segs) else endsec
            t += max(0, e - s['start'])
    return round(t / 60, 1)
out = []
for a in ARMS:
    name, d = a.split('=', 1)
    R = json.load(open(os.path.join(d, 'run.json')))
    for g in R['guests']:
        if not g: continue
        G = g.get('gain') or {}
        kc(list(G.keys()))
        parts = [(i, n, n * K.get(i, 0)) for i, n in G.items() if K.get(i, 0) > 0]
        segs = g.get('segs', [])
        endsec = segs[-1]['end'] if segs and segs[-1].get('end') is not None else 3600
        starve = []; seen = set()
        for s in segs:
            b = s.get('body') or {}
            if isinstance(b.get('hunger'), (int, float)) and b['hunger'] <= 0 and s['item'] not in seen:
                seen.add(s['item']); starve.append(f"{s['start'] // 60}분 {s['item']}: {s.get('guide', '')[:70]}")
        out.append(dict(arm=name, v=g.get('vname'), err=g.get('err'), kcal=round(sum(p[2] for p in parts)), items=' · '.join(f'{i} {n}' for i, n, _ in parts),
            firstEat=(round(g['ms']['먹기'] / 60, 1) if (g.get('ms') or {}).get('먹기') is not None else None),
            hp=(g.get('end') or {}).get('hp'), hunger=(g.get('end') or {}).get('hunger'), downs=g.get('downs', 0),
            noneMin=segmin(segs, lambda t: '먹을 것이 없습니다' in t, endsec),
            reachFood=segmin(segs, lambda t: '배가 고픕니다. 걸어서 닿는' in t and '낚을 물' not in t, endsec),
            fishMin=segmin(segs, lambda t: '배가 고픕니다' in t and ('낚' in t or '구워' in t or '구울' in t), endsec),
            boardMin=segmin(segs, lambda t: '배가 고픕니다' in t and '부탁' in t and '먹을 것을 받습니다' in t, endsec),
            catches=len(g.get('catches') or []), cooks=len(g.get('cooks') or []), casts=len(g.get('casts') or []), reachWalk=g.get('reachWalk', 0),
            starveTop=starve[:4]))
json.dump(out, sys.stdout, ensure_ascii=False, indent=1)
