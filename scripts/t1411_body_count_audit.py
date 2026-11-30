"""Registered resident-body counts, distinct from identity or total player entries."""


def body_count_audit(rows, *, enforce=False, report_gaps=False):
    deficits = [dict(day=r['day'], population=r['pop'], registeredBodies=r['bodies'],
                     gap=r['pop']-r['bodies']) for r in rows if r['bodies'] < r['pop']]
    ratios = [r['bodies']/r['pop'] for r in rows if r['pop'] > 0]
    result = dict(applicable=bool(rows), passed=not deficits if rows else None,
                  status=('RED' if deficits else 'PASS') if rows else 'UNOBSERVED',
                  minRegisteredBodyRatio=min(ratios) if ratios else None,
                  maxRegisteredBodyGap=max((r['gap'] for r in deficits), default=0),
                  affectedDays=[r['day'] for r in deficits], observations=deficits,
                  mode='record-red-gaps' if report_gaps else 'strict',
                  definition='Sum across village npcPids of entries found in players. Not a unique census of all player objects or proof of physical disappearance; identity membership is a separate audit.')
    if enforce and deficits and not report_gaps:
        raise AssertionError(('registered body count coverage', result))
    return result
