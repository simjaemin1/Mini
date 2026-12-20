# [T2304] 손님 한 시간 표 — tab82 꼴 + 카드 칸: 첫 먹기(분) · kcal · 끝 체력 · 굶어 깎이기 앞에 먹었나(허기 0 이 처음 닿은 때 ↔ 첫 먹기) · 같은 말에 머문 가장 긴 분 · 그 말
import json, subprocess, sys, os
K = {}
def kc(items):
    need = [i for i in items if i not in K]
    if need:
        K.update(json.loads(subprocess.check_output(['node', '-e', "const K=require('./server/kcal');const o={};for(const a of process.argv.slice(1))o[a]=K.kcalOf(a)||0;console.log(JSON.stringify(o))"] + need, cwd='/home/user/Mini')))
out = []
for a in sys.argv[1:]:
    name, d = a.split('=', 1)
    f = os.path.join(d, 'run.json')
    if not os.path.exists(f): continue
    R = json.load(open(f))
    for g in R['guests']:
        if not g: continue
        G = g.get('gain') or {}; kc(list(G.keys()))
        parts = [(i, n, n * K.get(i, 0)) for i, n in G.items() if K.get(i, 0) > 0]
        segs = g.get('segs', [])
        endsec = segs[-1]['end'] if segs and segs[-1].get('end') is not None else 3600
        fe = (g.get('ms') or {}).get('먹기')
        st0 = next((s['start'] for s in segs if isinstance((s.get('body') or {}).get('hunger'), (int, float)) and s['body']['hunger'] <= 0), None)
        best = (0, '')   # 같은 말(칸 글) 이어진 가장 긴 분
        i = 0
        while i < len(segs):
            j = i; t = segs[i].get('guide', '')
            while j + 1 < len(segs) and segs[j + 1].get('guide', '') == t: j += 1
            e = segs[j + 1]['start'] if j + 1 < len(segs) else endsec
            if e - segs[i]['start'] > best[0]: best = (e - segs[i]['start'], t)
            i = j + 1
        out.append(dict(arm=name, v=g.get('vname'), err=g.get('err'), kcal=round(sum(p[2] for p in parts)), items=' · '.join(f'{i} {n}' for i, n, _ in parts),
            firstEat=(round(fe / 60, 1) if fe is not None else None), hp=(g.get('end') or {}).get('hp'),
            starveAt=(round(st0 / 60, 1) if st0 is not None else None), beforeStarve=(fe is not None and (st0 is None or fe <= st0)),
            stuckMin=round(best[0] / 60, 1), stuckGuide=best[1][:140], catches=len(g.get('catches') or []), cooks=len(g.get('cooks') or []),
            kicked=any('다른 곳에서 로그인' in json.dumps(x, ensure_ascii=False) for x in (g.get('acts') or [])[-5:]) ))
json.dump(out, sys.stdout, ensure_ascii=False, indent=1)
