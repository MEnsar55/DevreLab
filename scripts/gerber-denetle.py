"""Üretim dosyalarını DevreLab'dan bağımsız okur (gerbonara), bakırdan bağlantıları çıkarıp devreyle karşılaştırır."""
import json, sys, pathlib
from collections import defaultdict
from gerbonara import GerberFile, ExcellonFile
from gerbonara.utils import MM
from gerbonara.graphic_primitives import Circle, Line, Rectangle, ArcPoly, Arc
from shapely.geometry import Point, LineString, Polygon, box
from shapely.affinity import rotate
from shapely.ops import unary_union
from shapely.strtree import STRtree
def geo(p):
    if isinstance(p, Circle): return Point(p.x, p.y).buffer(p.r, 32)
    if isinstance(p, Line): return LineString([(p.x1, p.y1), (p.x2, p.y2)]).buffer(p.width / 2, 32) if (p.x1, p.y1) != (p.x2, p.y2) else Point(p.x1, p.y1).buffer(p.width / 2, 32)
    if isinstance(p, Rectangle): return rotate(box(p.x - p.w / 2, p.y - p.h / 2, p.x + p.w / 2, p.y + p.h / 2), p.rotation, use_radians=True)
    if isinstance(p, ArcPoly): return Polygon(p.outline).buffer(0)
    raise SystemExit('bilinmeyen: ' + type(p).__name__)
def bakir(f):
    s, grup, kutup = Polygon(), [], True
    def isle():
        nonlocal s, grup
        if grup: u = unary_union(grup); s = s.union(u) if kutup else s.difference(u)
        grup = []
    for o in GerberFile.open(f).objects:
        for p in o.to_primitives(MM):
            if p.polarity_dark != kutup: isle(); kutup = p.polarity_dark
            grup.append(geo(p))
    isle(); return [g for g in getattr(s, 'geoms', [s]) if g.area > 1e-4]
kotu = 0
for d in sorted(pathlib.Path('.shots/gerber').iterdir()):
    n = json.loads((d / 'ag.json').read_text('utf8')); P, kat = [], []
    for L, u in ((0, 'F'), (1, 'B')):
        f = d / f'devre-{u}_Cu.gbr'
        if f.exists():
            for g in bakir(f): P.append(g); kat.append(L)
    par = list(range(len(P)))
    def bul(i):
        while par[i] != i: i = par[i]
        return i
    T = STRtree(P); del_ = 0
    for o in ExcellonFile.open(d / 'devre-PTH.drl').objects:
        c = Point(o.x, o.y); k = [i for i in T.query(c.buffer(o.tool.diameter / 2 + .02)) if P[i].intersects(c.buffer(o.tool.diameter / 2 + .02))]; del_ += 1
        for i in k[1:]: par[bul(i)] = bul(k[0])
    grup, H = {}, []; sahip = defaultdict(set); kume = defaultdict(set)
    for p in n['pads']:
        c = Point(p['x'], p['y']); k = {bul(i) for i in T.query(c) if P[i].contains(c) and p['kat'] in (-1, kat[i])}
        if not k: H.append(f"{p['ad']} pedi bakırda yok"); continue
        if len(k) > 1: H.append(f"{p['ad']} iki ayrı bakırda")
        r = k.pop(); sahip[r].add(p['net']); kume[p['net']].add((r, p['g']))
    for r, s in sahip.items():
        if len(s) > 1: H.append('KISA DEVRE: ' + ', '.join(p['ad'] for p in n['pads'] if p['net'] in s)[:120])
    for net, s in kume.items():
        # kart içinden birleşik pinler (g) aynı grup sayılır
        q = list({r for r, _ in s}); pr = {r: r for r in q}
        def b2(r):
            while pr[r] != r: r = pr[r]
            return r
        ic = defaultdict(list)
        for r, g in s:
            if g: ic[g].append(r)
        for l in ic.values():
            for r in l[1:]: pr[b2(r)] = b2(l[0])
        if len({b2(r) for r in q}) > 1: H.append('KOPUK: ' + ', '.join(p['ad'] for p in n['pads'] if p['net'] == net)[:120])
    en = 9
    for i, g in enumerate(P):
        for j in T.query(g.buffer(.5)):
            if j > i and kat[i] == kat[j] and bul(i) != bul(j): en = min(en, g.distance(P[j]))
    if en < n['aralik'] - .006: H.append(f'aralık {en:.3f} < {n["aralik"]}')
    olu = sum(1 for i in range(len(P)) if bul(i) not in sahip)
    if olu: H.append(f'{olu} sahipsiz bakır adası')
    kotu += bool(H) ; print('✕' if H else '✓', d.name, f'{len(P)} bakır, {del_} delik, en dar {en:.3f} mm', '; '.join(H[:4]))
sys.exit(1 if kotu else 0)
