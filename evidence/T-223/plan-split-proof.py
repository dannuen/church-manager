# T-223 proof: every line of PLAN.md at aca015c is in the new PLAN.md or in docs/plans/plan-<n>.md, word for word.
# Run from the project root: python evidence/T-223/plan-split-proof.py
import subprocess
from collections import Counter

old = subprocess.run(['git', 'show', 'aca015c:PLAN.md'], capture_output=True, check=True).stdout.decode('utf8').split('\n')
new = Counter()
for f in ['PLAN.md'] + [f'docs/plans/plan-{n}.md' for n in range(3, 8)]:
    new.update(open(f, encoding='utf8', newline='').read().split('\n'))
oldc = Counter(old)
missing = oldc - new   # old lines found nowhere now
added = new - oldc     # new lines that were not in the old PLAN.md
blank = lambda c: {k: v for k, v in c.items() if k.strip()}
print(f'old PLAN.md lines: {len(old)}, non-blank missing: {sum(blank(missing).values())}, non-blank added: {sum(blank(added).values())}')
for k in blank(missing):
    print('MISSING:', k[:200])
for k in blank(added):
    print('ADDED:  ', k[:200])
