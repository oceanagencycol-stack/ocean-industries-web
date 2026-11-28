#!/usr/bin/env python3
"""v6 final (7 tomas) → v7 (8 tomas): remapea los data-t de index.html. La toma vieja S2 (nubes → mar) se volvió dos
tomas (S2 a través de las nubes y S3 roza el agua), así que u nuevo = u si u ≤ 2; 2 + 2(u − 2) si 2 < u ≤ 3; u + 1 después.
Uso (una sola vez): python3 tools/v7-retime.py"""
import json, os, re
FPS = 24
ROOT = os.path.join(os.path.dirname(__file__), '..')
OLD = [0, 240, 431, 622, 813, 1004, 1195, 1480]
NEW = json.load(open(os.path.join(ROOT, 'src', 'v4', 'film.json')))['frames']
assert len(NEW) == 9, NEW
def u_of(f, cuts):
    for k in range(len(cuts) - 1):
        if f < cuts[k + 1] or k == len(cuts) - 2:
            return k + min(1, (f - cuts[k]) / (cuts[k + 1] - cuts[k]))
def remap(u):
    return u if u <= 2 else (2 + 2 * (u - 2) if u <= 3 else u + 1)
def sec(u, cuts):
    k = min(int(u), len(cuts) - 2)
    return (cuts[k] + (u - k) * (cuts[k + 1] - cuts[k])) / FPS
p = os.path.join(ROOT, 'index.html')
t = open(p).read()
def sub(mo):
    a, b = (float(x) for x in mo.group(1).split(':'))
    na, nb = (round(sec(remap(u_of(x * FPS, OLD)), NEW), 2) for x in (a, b))
    return f'data-t="{na:g}:{nb:g}"'
t2, n = re.subn(r'data-t="([\d.]+:[\d.]+)"', sub, t)
open(p, 'w').write(t2)
print(n, 'rótulos remapeados')
