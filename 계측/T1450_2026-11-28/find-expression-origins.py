#!/usr/bin/env python3
"""Trace exact added expressions in this base's file history, without running a world.

First exact declaration/formula occurrence in this file is not proof of the first
semantic policy in another file, a differently formatted ancestor, or a measurement.
"""
import datetime, gzip, hashlib, json, re, subprocess
from pathlib import Path

out = Path(__file__).resolve().parent
root = out.parent.parent
review = json.loads((out/'reviewed-policy-rows.json').read_text())
base, file = review['base'], 'sim/economy-sim.js'
names = {
    'production.tool-glut': '_toolGlut',
    'production.copper-glut': '_metalGlut',
    'production.obsidian-glut': '_obsGlut',
    'production.jade-glut': '_jadeGlut',
    'production.price-saturation-band': 'raw',
    'production.saturation-food-guard': 'sec',
}
gates = {g['id']: g for g in review['gates']}
pattern = '_metalGlut|_obsGlut|_jadeGlut|_toolGlut|const raw = Math.max|const sec = SAT_ALWAYS'
command = ['git', 'log', base, '--reverse', '--format=@@COMMIT@@%H%x09%aI%x09%s',
    '--no-ext-diff', '--unified=5', '-p', '-G', pattern, '--', file]
history = subprocess.check_output(command, cwd=root, text=True)
(out/'production-expression-history.txt.gz').write_bytes(gzip.compress(history.encode(), mtime=0))
found = {}
for block in history.split('@@COMMIT@@')[1:]:
    lines = block.splitlines()
    commit, stamp, subject = lines[0].split('\t', 2)
    for id, name in names.items():
        if id in found:
            continue
        expression = gates[id]['expression']
        matches = [i for i, line in enumerate(lines)
            if line.startswith('+') and not line.startswith('+++')
            and re.search(r'\bconst\s+'+re.escape(name)+r'\s*=', line)
            and expression in line]
        if not matches:
            continue
        i = matches[0]
        found[id] = dict(file=file, name=name, commit=commit, authorISO=stamp,
            authorDateUTC=datetime.datetime.fromisoformat(stamp).astimezone(datetime.timezone.utc).date().isoformat(),
            subject=subject, addedLine=lines[i][1:],
            addedLineSha256=hashlib.sha256(lines[i][1:].encode()).hexdigest(),
            patchContext='\n'.join(lines[max(1,i-5):i+3]),
            currentExpression=expression, currentExpressionSha256=gates[id]['sourceSha256'],
            sameLiteralFormula=True, measuredCurrentWorld=False,
            scopeCaution='같은 파일의 이 선언명·현재와 같은 수식이 처음 추가된 줄. 다른 이름/서식/파일의 더 이른 정책과 숫자 최초 도입은 별도 추적 대상.',
            measurementCaution='당시 주석은 생산 포만·재고 무한 누적 방지의 설계 설명이다. 현재 세계에서 이 경계 수를 측정 확정했다는 증거로 쓰지 않는다.')
assert set(found) == set(names), sorted(set(names)-set(found))
assert subprocess.check_output(['git','rev-parse','--is-shallow-repository'],cwd=root,text=True).strip()=='false'
(out/'production-expression-origins.json').write_text(json.dumps(dict(base=base,
    scope=__doc__.strip(), command=command,
    historySha256=hashlib.sha256(history.encode()).hexdigest(),found=found),ensure_ascii=False,indent=1)+'\n')
print(json.dumps(dict(exactDeclarationFormulaFirstSeen=len(found),worldsLaunched=0)))
