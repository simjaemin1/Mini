# T2029 — k1000 ck(날 1,000 · /home/user/t1936/K1) 에서 1,100 까지(25날 마디 넷) 판 폴더: python3 prep29.py <off|on> <새 폴더>
import json, os, shutil, sys
arm, dst = sys.argv[1], sys.argv[2].rstrip('/')
src = '/home/user/t1936/K1'
os.makedirs(dst + '/run', exist_ok=True); os.makedirs(dst + '/obs', exist_ok=True)
shutil.copytree(src + '/run/ck', dst + '/run/ck', dirs_exist_ok=True)
p = json.load(open(src + '/run/progress.json'))
assert int(open(src + '/run/ck/day').read()) == 1000
p['ck'] = 1000
p['env'] = {k: v.replace(src + '/', dst + '/') if isinstance(v, str) else v for k, v in p['env'].items()}
p['env']['NODE_OPTIONS'] = p['env']['NODE_OPTIONS'].replace(' --require /home/user/Mini/계측/T1944_2026-12-08/t1944-obs.cjs', '')
p['env'].pop('T1944_OUT', None)
if arm == 'on': p['env']['T2029_BEAST_REENTER'] = '1'
p['dir'] = dst + '/run'; p['days'] = 1100; p['done'] = False; p['tries'] = 0
p['segs'] = [s for s in p['segs'] if s['to'] <= 1000]
p['cuts'] = sorted(set([c for c in p['cuts'] if c <= 1000] + [1025, 1050, 1075]))
p.pop('ended', None)
json.dump(p, open(dst + '/run/progress.json', 'w'), indent=1)
print(dst, p['ck'], p['cuts'][-4:], p['env'].get('T2029_BEAST_REENTER'))
