# [T2261] 손님 한 시간 표 — run.json 들(팔 이름=폴더) → 먹은 kcal · 품목 · 쓰러짐 · 끝 배고픔 · 「지금 할 일」 차례 · 먹을 것 없음 분 · 부탁 삯 · 낚시
import json, subprocess, sys, re, os
ARMS = sys.argv[1:]   # 꼴 이름=폴더
K = {}
def kc(items):
    need = [i for i in items if i not in K]
    if need:
        K.update(json.loads(subprocess.check_output(['node', '-e', "const K=require('./server/kcal');const o={};for(const a of process.argv.slice(1))o[a]=K.kcalOf(a)||0;console.log(JSON.stringify(o))"] + need, cwd='/home/user/Mini')))
EAT = re.compile(r'^(.+?)을\(를\) 먹었습니다')
def ko2key(g):
    return None
out = []
for a in ARMS:
    name, d = a.split('=', 1)
    R = json.load(open(os.path.join(d, 'run.json')))
    for g in R['guests']:
        G = g.get('gain') or {}
        kc(list(G.keys()))
        parts = [(i, n, n * K.get(i, 0)) for i, n in G.items() if K.get(i, 0) > 0]
        eaten = {}
        for n in g.get('notices', []):
            m = EAT.match(n[1])
            if m: eaten[m.group(1)] = eaten.get(m.group(1), 0) + 1
        segs = g.get('segs', [])
        order = []; seen = set()
        for s in segs:
            it = s['item']
            if it not in seen: seen.add(it); order.append([it, s['start']])
        ht = []; hseen = set()
        for s in segs:
            gd = s.get('guide', '')
            if '배가 고' not in gd: continue
            k = re.sub(r'[0-9]+걸음', 'N걸음', re.sub(r'(해 뜨는 |해 지는 )?(북|남)?쪽으로', '…쪽으로', gd))
            if k not in hseen: hseen.add(k); ht.append(f"{s['start'] // 60}분 {k[:110]}")
        # 먹을 것 없음 말이 떠 있던 초
        none_s = 0
        for i, s in enumerate(segs):
            if '먹을 것이 없습니다' in s.get('guide', ''):
                end = segs[i + 1]['start'] if i + 1 < len(segs) else (g.get('ms') or {}).get('끝', s['start'])
                none_s += max(0, end - s['start'])
        wage = [n for n in g.get('notices', []) if ('삯' in n[1] or '부탁을 채' in n[1] or '받았습니다' in n[1])]
        fish = sum(v for k, v in G.items() if k.startswith('fish') or k in ('carp', 'crucian', 'mackerel'))
        fishN = [n for n in g.get('notices', []) if '낚았' in n[1] or '물고기' in n[1] and '낚시는 Shift' not in n[1]]
        downs = g.get('downs', 0)
        downWhy = [n[1][:60] for n in g.get('notices', []) if '쓰러' in n[1]]
        out.append(dict(arm=name, v=g['vname'], kcal=round(sum(p[2] for p in parts)), items=' · '.join(f'{i} {n}' for i, n, _ in parts),
                        eaten=eaten, downs=downs, downWhy=downWhy[:3], hunger=(g.get('end') or {}).get('hunger'), hp=(g.get('end') or {}).get('hp'),
                        order=' → '.join(f"{it}({t // 60}분)" for it, t in order), hungerTexts=ht, noneMin=round(none_s / 60, 1), wage=len(wage), wageTxt=[w[1][:60] for w in wage[:2]],
                        fish=fish, fishN=len(fishN), gain=G))
json.dump(out, open('/dev/stdout', 'w'), ensure_ascii=False, indent=1)
