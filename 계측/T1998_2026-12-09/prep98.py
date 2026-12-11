# T1998 — T1986 끝(날 1,200) ck 에서 100날 더(25날 마디) 판 폴더를 만든다: python3 prep98.py <옛 판 폴더> <새 폴더>
import json, os, shutil, sys
src, dst = sys.argv[1], sys.argv[2]
os.makedirs(dst + '/run', exist_ok=True); os.makedirs(dst + '/obs', exist_ok=True)
shutil.copytree(src + '/run/ck', dst + '/run/ck', dirs_exist_ok=True)
p = json.load(open(src + '/run/progress.json'))
ckd = int(open(src + '/run/ck/day').read())   # ★마지막 마디는 ck 를 안 남긴다 — ck 폴더의 날(KD 1,175 · K12 1,100)에서 다시 돈다
p['ck'] = ckd
old = src.rstrip('/'); new = dst.rstrip('/')
p['env'] = {k: v.replace(old + '/', new + '/') if isinstance(v, str) else v for k, v in p['env'].items()}
p['dir'] = new + '/run'; p['days'] = 1300; p['done'] = False; p['tries'] = 0
p['cuts'] = sorted(set((p.get('cuts') or []) + [1100, 1125, 1150, 1175, 1200, 1225, 1250, 1275]))
p.pop('ended', None)
json.dump(p, open(dst + '/run/progress.json', 'w'), indent=1)
print(new, p['ck'], p['cuts'][-5:], {k: v for k, v in p['env'].items() if 'OUT' in k or k.endswith('_OBS')})
