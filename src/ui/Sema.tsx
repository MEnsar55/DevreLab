import { useMemo } from 'react'
import { useS } from './store'
import { buildSema } from '../core/sema'
import { bounds } from '../core/layout'
import { pinDir, pinPos, size } from '../core/geom'
import { fmtVal } from '../core/parts'
import { t as cev } from '../core/ceviri'
import { tf, useView, Zoom } from './Canvas'
const SY: Record<string, string> = {
  direnc: 'M0 10H8M32 10H40M8 4H32V16H8Z', kondansator: 'M0 10H17M23 10H40M17 1V19M23 1V19', elektrolitik: 'M0 10H17M23 10H40M17 1V19M26 1Q20 10 26 19M8 1V7M5 4H11', bobin: 'M0 10H6M34 10H40M6 10a3.5 5 0 0 1 7 0a3.5 5 0 0 1 7 0a3.5 5 0 0 1 7 0a3.5 5 0 0 1 7 0', ldr: 'M0 10H8M32 10H40M8 4H32V16H8ZM12-8L18 1M18 1l-1-4M18 1l-4-2M20-8L26 1M26 1l-1-4M26 1l-4-2', ntc: 'M0 10H8M32 10H40M8 4H32V16H8ZM8 21H13L29-1',
  led: 'M0 10H13M27 10H40M13 2V18L27 10ZM27 2V18M22-1L28-8M28-8l-4 1M28-8l-1 4M28 1L34-6M34-6l-4 1M34-6l-1 4', diyot: 'M0 10H13M27 10H40M13 2V18L27 10ZM27 2V18', zener: 'M0 10H13M27 10H40M13 2V18L27 10ZM23 0L27 2V18L31 20', buton: 'M0 10H10M30 10H40M10 3H30M20 3V-4M14-4H26', 'dc-motor': 'M0 10H9M31 10H40M31 10a11 11 0 1 1-22 0a11 11 0 1 1 22 0M15 15V6L20 12L25 6V15', buzzer: 'M0 10H10M30 10H40M10 0V20A12 10 0 0 0 30 20V0Z', voltmetre: 'M0 10H9M31 10H40M31 10a11 11 0 1 1-22 0a11 11 0 1 1 22 0M15 5L20 15L25 5', ampermetre: 'M0 10H9M31 10H40M31 10a11 11 0 1 1-22 0a11 11 0 1 1 22 0M15 15L20 5L25 15M17 12H23', pil: 'M0 10H16M24 10H40M16 0V20M24 5V15M6 1V7M3 4H9', 'sinyal-uretec': 'M0 10H9M31 10H40M31 10a11 11 0 1 1-22 0a11 11 0 1 1 22 0M13 10q3.500-8 7 0t7 0',
}
for (const k of ['pil-9v', 'pil-aa4', 'lipo', 'guc-kaynagi']) SY[k] = SY.pil
export function Sema() {
  const cc = useS(s => s.cc), nl = useS(s => s.nl), sel = useS(s => s.sel), S = useMemo(() => buildSema(cc, nl), [cc, nl]), b = bounds(S.cc, S.routes.map(r => r.pts)), V = useView({ x0: b.x0 - 50, y0: b.y0 - 50, x1: b.x1 + 50, y1: b.y1 + 60 }, S), z = V.v
  return <div className="ws"><svg ref={V.ref} className="canvas sema" onPointerDown={V.pan}><g transform={`translate(${z.x} ${z.y}) scale(${z.k})`} id="sahne">
    {S.routes.map((r, i) => <path key={i} d={'M' + r.pts.map(p => p.join(' ')).join('L')} className="sw" />)}
    {S.cc.comps.map(c => { const d = S.cc.defs.get(c.id)!, s = SY[d.id], [w, h] = size(d, c.rot), v = c.props.deger ?? c.props.gerilim, u = d.props.deger?.birim ?? 'V'; return <g key={c.id} className={sel.has(c.id) ? 'ssel' : ''}><g transform={tf(c, d)}>{s ? <path d={s} className="sy" /> : <><rect width={d.w} height={d.h} className="sb" />{d.pins.map(p => <text key={p.n} x={p.x ? p.x - 5 : 5} y={p.y + 3} className="sp" textAnchor={p.x ? 'end' : 'start'}>{p.n.replace(/\.\d+$/, '')}</text>)}</>}</g>{(() => { const q = !!s && c.rot % 180 !== 0, X = q ? c.x + w + 3 : c.x + w / 2, Y = q ? c.y + h / 2 + 3 : c.y - (s ? 8 : 6), t = s ? (v ? fmtVal(v, u) : '') : cev(d.ad); return <text x={X} y={Y} className="sn" data-ham textAnchor={q ? 'start' : 'middle'}>{c.id}{t && <tspan className="sv" dx={5}>{t}</tspan>}</text> })()}</g> })}
    {S.flags.map((f, i) => { const c = S.cc.comps.find(x => x.id === f.c)!, d = S.cc.defs.get(f.c)!, p = d.pins.find(q => q.n === f.p)!, [x, y] = pinPos(c, d, p), k = pinDir(d, p, c.rot), dx = [12, 0, -12, 0][k], dy = [0, 12, 0, -12][k], X = x + dx, Y = y + dy; return <g key={i} className={f.gnd ? 'fg' : 'fv'}><path d={`M${x} ${y}L${X} ${Y}`} />{f.gnd ? <path d={`M${X} ${Y}v5M${X - 7} ${Y + 5}h14M${X - 4.500} ${Y + 8}h9M${X - 2} ${Y + 11}h4`} /> : <><path d={`M${X} ${Y}v-6M${X - 5} ${Y - 6}h10`} /><text data-ham x={X} y={Y - 9} textAnchor="middle">{f.name}</text></>}</g> })}
    {(() => { const m = new Map<string, Map<number, Set<string>>>(); for (const r of S.routes) for (let i = 0; i < r.pts.length; i++) for (const j of [i - 1, i + 1]) { const a = r.pts[i], q = r.pts[j]; if (!q) continue; const k = a.join(); if (!m.has(k)) m.set(k, new Map()); const g = m.get(k)!; if (!g.has(r.net)) g.set(r.net, new Set()); g.get(r.net)!.add(Math.sign(q[0] - a[0]) + ',' + Math.sign(q[1] - a[1])) } return [...m].filter(([, g]) => [...g.values()].some(s => s.size > 2)).map(([k]) => <circle key={k} cx={k.split(',')[0]} cy={k.split(',')[1]} r={2.800} className="sj" />) })()}
  </g></svg><Zoom V={V} /></div>
}
