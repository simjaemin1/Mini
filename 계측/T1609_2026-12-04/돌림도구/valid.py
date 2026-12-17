import json,sys
try:
    d=json.load(open(sys.argv[1]))
except Exception: sys.exit(1)
if d.get('err'): sys.exit(1)
a=d.get('a1') or d.get('a0') or {}
if not a.get('viewN') or a.get('totalHeld',0) < 0.5*a.get('welcomeBuildings',0) or a.get('bidsN',-1) < 0: sys.exit(1)
sys.exit(0)
