import { t } from '../ceviri'
import { ascii, glyph } from '../font'
import { don, katta, nokUz, sekil, sg } from './geo'
import { DOLGU_CIZGI, footBox, kolListe, type Dolgu, type Pad, type Pcb } from './pcb'
/** 5x7 yazı tipini çizgi parçalarına çevirir */
export function textStrokes(s: string, x: number, y: number, h: number): [number, number, number, number][] {
  const u = h / 7, o: [number, number, number, number][] = []; let cx = x
  for (const ch of ascii(s)) { const g = glyph(ch.charCodeAt(0)), on = (i: number, j: number) => i >= 0 && i < 5 && j >= 0 && j < 7 && (g[i] >> j & 1) === 1, used = new Set<number>()
    for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) if (on(i, j) && !on(i - 1, j) && on(i + 1, j)) { let k = i; while (on(k + 1, j)) k++; o.push([cx + i * u, y + j * u, cx + k * u, y + j * u]); for (let q = i; q <= k; q++) used.add(q * 8 + j) }
    for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) if (on(i, j) && !on(i, j - 1) && on(i, j + 1)) { let k = j; while (on(i, k + 1)) k++; o.push([cx + i * u, y + j * u, cx + i * u, y + k * u]); for (let q = j; q <= k; q++) used.add(i * 8 + q) }
    for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) if (on(i, j)) for (const d of [1, -1]) if (on(i + d, j + 1) && !on(i + d, j) && !on(i, j + 1)) { o.push([cx + i * u, y + j * u, cx + (i + d) * u, y + (j + 1) * u]); used.add(i * 8 + j); used.add((i + d) * 8 + j + 1) }
    for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) if (on(i, j) && !used.has(i * 8 + j)) o.push([cx + i * u, y + j * u, cx + i * u, y + j * u]); cx += 6 * u }
  return o
}
type Ap = { w: number; h: number; sk: 'o' | 'r' }
const ap = (p: Ap, e = 0) => { const w = (p.w + 2 * e).toFixed(4), h = (p.h + 2 * e).toFixed(4); return p.sk === 'r' ? `R,${w}X${h}` : Math.abs(p.w - p.h) < 1e-6 ? `C,${w}` : `O,${w}X${h}` }
class G {
  ap = new Map<string, number>(); body: string[] = []; son = 0; ns = ''
  constructor(public H: number, public fn: string, public pol = 'Positive') { }
  c(x: number, y: number) { return `X${Math.round(x * 1e6)}Y${Math.round((this.H - y) * 1e6)}` }
  /** Sonraki şekillerin hattı ve pini (Gerber X2) */
  hat(n: string, pin?: [string, string]) { const k = n + '|' + (pin ?? ''); if (k === this.ns) return; this.ns = k; const x = (s: string) => [...s].map(c => /[\w .+\-/()]/.test(c) && c < '\x7f' ? c : '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')).join(''); this.body.push('%TD*%', `%TO.N,${n ? x(n) : 'N/C'}*%`); if (pin) this.body.push(`%TO.P,${x(pin[0])},${x(pin[1])}*%`) }
  use(k: string) { let d = this.ap.get(k); if (!d) this.ap.set(k, d = 10 + this.ap.size); if (d !== this.son) this.body.push(`D${this.son = d}*`) }
  line(x1: number, y1: number, x2: number, y2: number, w: number, is = '') { this.use(`C,${w.toFixed(4)}${is}`); this.body.push(this.c(x1, y1) + 'D02*', this.c(x2, y2) + 'D01*') }
  flash(x: number, y: number, k: string) { this.use(k); this.body.push(this.c(x, y) + 'D03*') }
  alan(p: [number, number][]) { this.body.push('G36*', this.c(...p[0]) + 'D02*', ...[...p.slice(1), p[0]].map(q => this.c(...q) + 'D01*'), 'G37*') }
  rect(x0: number, y0: number, x1: number, y1: number) { this.alan([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) }
  lp(d: 'D' | 'C') { this.body.push(`%LP${d}*%`) }
  out() { return ['G04 DevreLab*', '%TF.GenerationSoftware,DevreLab,DevreLab,0.2*%', `%TF.FileFunction,${this.fn}*%`, `%TF.FilePolarity,${this.pol}*%`, '%TF.SameCoordinates,Original*%', '%FSLAX46Y46*%', '%MOMM*%', '%LPD*%', 'G01*', ...[...this.ap].flatMap(([k, d]) => { const [a, is] = k.split('@'); return is ? [`%TA.AperFunction,${is}*%`, `%ADD${d}${a}*%`, '%TD*%'] : [`%ADD${d}${a}*%`] }), ...this.body, 'M02*', ''].join('\n') }
}
/** Kart dış hattı; köşe yuvarlatması kısa doğrularla */
export function cerceve(b: { w: number; h: number; yar: number }, ic = 0): [number, number][] {
  const r = Math.max(0, b.yar - ic), x0 = ic, y0 = ic, x1 = b.w - ic, y1 = b.h - ic; if (r < 0.05) return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
  const o: [number, number][] = [], n = 12; for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]]) for (let i = 0; i <= n; i++) { const t = (a + 90 * i / n) * Math.PI / 180; o.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]) } return o
}
function bakir(b: Pcb, L: 0 | 1): string {
  const g = new G(b.h, `Copper,L${L + 1},${L ? 'Bot' : 'Top'}`), P = b.pads.filter(p => katta(p, L)), D = b.dolgu.filter(q => q.kat === L), N = (n: number) => b.nets.nets[n]?.name ?? ''
  // iç içe alanlar büyükten küçüğe çizilir: GND, içindeki delik, delikteki güç alanı, onun deliği…
  let del = false; for (const q of D.flatMap(d => d.poli.map(p => ({ ...p, net: d.net }))).map(q => ({ ...q, al: Math.abs(q.p.reduce((s, a, i) => { const c = q.p[(i + 1) % q.p.length]; return s + a[0] * c[1] - c[0] * a[1] }, 0)) })).sort((x, y) => y.al - x.al)) { if (q.delik !== del) { del = q.delik; g.lp(del ? 'C' : 'D') } g.hat(N(q.net)); g.alan(q.p) } if (del) g.lp('D')
  for (const d of D) { g.hat(N(d.net)); for (const { p } of d.poli) p.forEach((a, i) => { const c = p[(i + 1) % p.length]; g.line(a[0], a[1], c[0], c[1], DOLGU_CIZGI, '@Conductor') }); for (const k of kolListe(b, d)) g.line(...k.s, k.w, '@Conductor') }
  for (const t of b.tracks) if (t.layer === L) { g.hat(N(t.net)); g.line(...sg(t), t.w, '@Conductor') } for (const v of b.vias) { g.hat(N(v.net)); g.flash(v.x, v.y, ap({ w: v.w, h: v.w, sk: 'o' }) + '@ViaPad') } const R = new Map(b.feet.map(f => [f.c, f.ref])); for (const p of P) { g.hat(N(p.net), [R.get(p.c) ?? p.c, p.p]); g.flash(p.x, p.y, ap(p) + (p.smd ? '@SMDPad,CuDef' : '@ComponentPad')) } return g.out()
}
const matkap = (T: [number, number, number][], H: number, tur: string) => { const m = new Map<string, [number, number][]>(); for (const [x, y, d] of T) { const k = d.toFixed(3); m.set(k, [...(m.get(k) ?? []), [x, y]]) } const t = [...m].sort((a, c) => +a[0] - +c[0]); return ['M48', `; #@! TF.FileFunction,${tur}`, 'FMAT,2', 'METRIC', ...t.map(([d], i) => `T${i + 1}C${d}`), 'G90', '%', 'G05', ...t.flatMap(([, h], i) => [`T${i + 1}`, ...h.map(([x, y]) => `X${x.toFixed(3)}Y${(H - y).toFixed(3)}`)]), 'T0', 'M30', ''].join('\n') }
export function gerbers(b: Pcb, ad = 'devre'): Record<string, string> {
  const f: Record<string, string> = {}, yuz = b.kural.katman === 1 ? [1] as const : [0, 1] as const
  for (const L of yuz) f[`${ad}-${L ? 'B' : 'F'}_Cu.gbr`] = bakir(b, L)
  for (const L of [0, 1] as const) {
    const U = L ? 'B' : 'F', Y = L ? 'Bot' : 'Top', P = b.pads.filter(p => katta(p, L)), S = silk(b, L)
    const m = new G(b.h, `Soldermask,${Y}`, 'Negative'); for (const p of P) m.flash(p.x, p.y, ap(p, 0.05)); for (const e of b.delikler) m.flash(e.x, e.y, ap({ w: e.d, h: e.d, sk: 'o' }, 0.1)); f[`${ad}-${U}_Mask.gbr`] = m.out()
    if (P.some(p => p.smd)) { const k = new G(b.h, `Paste,${Y}`); for (const p of P) if (p.smd) k.flash(p.x, p.y, ap(p)); f[`${ad}-${U}_Paste.gbr`] = k.out() }
    if (!L || S.length) { const s = new G(b.h, `Legend,${Y}`); for (const q of S) s.line(q[0], q[1], q[2], q[3], q[4]); f[`${ad}-${U}_SilkS.gbr`] = s.out() }
  }
  const e = new G(b.h, 'Profile,NP'), C = cerceve(b); C.forEach((p, i) => { const q = C[(i + 1) % C.length]; e.line(p[0], p[1], q[0], q[1], 0.1) }); f[`${ad}-Edge_Cuts.gbr`] = e.out()
  f[`${ad}-PTH.drl`] = matkap([...b.pads.filter(p => p.drill).map(p => [p.x, p.y, p.drill] as [number, number, number]), ...b.vias.map(v => [v.x, v.y, v.drill] as [number, number, number])], b.h, 'Plated,1,2,PTH')
  if (b.delikler.length) f[`${ad}-NPTH.drl`] = matkap(b.delikler.map(d => [d.x, d.y, d.d]), b.h, 'NonPlated,1,2,NPTH')
  return f
}
type Cz = [number, number, number, number, number]
/** Serigrafi: gövde çerçevesi, 1. pin işareti, referans, serbest yazılar. Lehim pencerelerine gelen kısımlar kırpılır. */
export function silk(b: Pcb, kat: 0 | 1 = 0): Cz[] {
  const o: Cz[] = [], P: Pad[] = b.pads.filter(p => katta(p, kat)), S = P.map(sekil)
  const serbest = (x: number, y: number) => x > 0.2 && y > 0.2 && x < b.w - 0.2 && y < b.h - 0.2 && !S.some(s => nokUz(s, x, y) < 0.18) && !b.delikler.some(d => Math.hypot(d.x - x, d.y - y) < d.d / 2 + 0.2)
  const clip = (x1: number, y1: number, x2: number, y2: number, w = 0.15) => { const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 0.25)); let s = -1; for (let i = 0; i <= n; i++) { const ok = serbest(x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n); if (ok && s < 0) s = i; if ((!ok || i === n) && s >= 0) { const e = ok ? i : i - 1; o.push([x1 + (x2 - x1) * s / n, y1 + (y2 - y1) * s / n, x1 + (x2 - x1) * e / n, y1 + (y2 - y1) * e / n, w]); s = -1 } } }
  /** alt yüzdeki yazı ayna basılır ki kart çevrilince düz okunsun */
  const yaz = (s: string, x: number, y: number, h: number, r = 0) => { const g = s.length * h / 7 * 6 - h / 7, w = h > 1.4 ? Math.min(0.3, h * 0.12) : 0.15; for (const q of textStrokes(s, 0, 0, h)) { const D = (a: number, c: number): [number, number] => { const [X, Y] = don(kat ? g - a : a, c, r); return [x + X, y + Y] }; clip(...D(q[0], q[1]), ...D(q[2], q[3]), w) } }
  const dolu: { x0: number; y0: number; x1: number; y1: number }[] = []
  for (const f of b.feet) { if ((f.alt ? 1 : 0) !== kat) continue; const q = footBox(f); clip(q.x0, q.y0, q.x1, q.y0); clip(q.x1, q.y0, q.x1, q.y1); clip(q.x1, q.y1, q.x0, q.y1); clip(q.x0, q.y1, q.x0, q.y0)
    const ilk = P.find(p => p.c === f.c && p.p === f.pads[0].p); if (ilk && f.pads.length > 2) { const x = ilk.x < q.x0 + 1.5 ? q.x0 - 0.45 : ilk.x > q.x1 - 1.5 ? q.x1 + 0.45 : ilk.x, y = x === ilk.x ? (ilk.y < (q.y0 + q.y1) / 2 ? q.y0 - 0.45 : q.y1 + 0.45) : ilk.y; if (serbest(x, y)) o.push([x, y, x, y, 0.5]) }
    const diger = b.feet.filter(g => g !== f && (g.alt ? 1 : 0) === kat).map(footBox), w = f.ref.length * 1.03 - 0.2, h = 1.2, mx = (q.x0 + q.x1) / 2, my = (q.y0 + q.y1) / 2, uy = (x: number, y: number) => x > 0.3 && y > 0.3 && x + w < b.w - 0.3 && y + h < b.h - 0.3 && ![...dolu, ...diger].some(d => x < d.x1 + 0.3 && x + w > d.x0 - 0.3 && y < d.y1 + 0.3 && y + h > d.y0 - 0.3) && [0, 0.25, 0.5, 0.75, 1].every(i => [0, 0.5, 1].every(j => serbest(x + w * i, y + h * j)))
    const aday: [number, number][] = [[mx - w / 2, q.y0 - 1.6], [mx - w / 2, q.y1 + 0.4], [q.x1 + 0.4, my - 0.6], [q.x0 - w - 0.4, my - 0.6], [mx - w / 2, my - 0.6], [mx - w / 2, q.y0 + 0.6], [mx - w / 2, q.y1 - 1.8], [q.x0 + 0.5, q.y0 + 0.5], [q.x1 - w - 0.5, q.y1 - 1.7]]; if (q.y1 - q.y0 > 8) aday.unshift([mx - w / 2, my - 0.6])
    const y = aday.find(a => uy(...a)) ?? [mx - w / 2, my - 0.6]; dolu.push({ x0: y[0], y0: y[1], x1: y[0] + w, y1: y[1] + h }); yaz(f.ref, y[0], y[1], h) }
  for (const y of b.yazilar) if (y.kat === kat) yaz(y.s, y.x, y.y, y.h, y.rot)
  return o
}
export const dolguYolu = (d: Dolgu) => d.poli.map(q => 'M' + q.p.map(a => a[0].toFixed(3) + ' ' + a[1].toFixed(3)).join('L') + 'Z').join('')
export const DOLGU_CIZGI_ = DOLGU_CIZGI
const tir = (s: string) => `"${s.replace(/"/g, '""')}"`
export function bom(b: Pcb, adOf: (id: string) => string): string { const m = new Map<string, { r: string[]; v: string; t: string; k: string }>(); for (const f of b.feet) { const k = f.type + '|' + f.val + '|' + f.kilif, e = m.get(k) ?? { r: [], v: f.val, t: f.type, k: f.kilif }; e.r.push(f.ref); m.set(k, e) } return '\ufeff' + [t('Referans;Adet;Parça;Değer;Kılıf'), ...[...m.values()].map(e => [tir(e.r.join(', ')), e.r.length, tir(adOf(e.t)), tir(e.v), tir(e.k)].join(';'))].join('\r\n') }
/** Dizgi siparişinde istenen parça listesi (yalnız yüzey montaj) */
export function dizgiBom(b: Pcb): string { const m = new Map<string, { v: string; k: string; r: string[] }>(); for (const f of b.feet) if (f.sm) { const v = f.val || f.type, k = v + '|' + f.kilif, e = m.get(k) ?? { v, k: f.kilif, r: [] }; e.r.push(f.ref); m.set(k, e) } return ['Comment,Designator,Footprint,LCSC Part #', ...[...m.values()].map(e => [tir(e.v), tir(e.r.join(',')), tir(e.k), ''].join(','))].join('\r\n') }
/** Üreticinin yazılımının okuduğu iş dosyası: kart boyu, katmanlar, kurallar ve dosyaların görevi */
export function isDosyasi(b: Pcb, G: Record<string, string>, ad: string, tarih: string): string {
  const K = b.kural, iki = K.katman === 2, mn = Math.min(K.iz, ...b.tracks.map(t => t.w)); return JSON.stringify({ Header: { GenerationSoftware: { Vendor: 'DevreLab', Application: 'DevreLab', Version: '1' }, CreationDate: tarih }, GeneralSpecs: { ProjectId: { Name: ad, GUID: '00000000-0000-4000-8000-000000000000', Revision: '1' }, Size: { X: b.w, Y: b.h }, LayerNumber: iki ? 2 : 1, BoardThickness: 1.6, Finish: 'HAL lead-free' }, DesignRules: [{ Layers: 'Outer', PadToPad: K.aralik, PadToTrack: K.aralik, TrackToTrack: K.aralik, MinLineWidth: mn }], FilesAttributes: Object.entries(G).filter(([k]) => k.endsWith('.gbr')).map(([Path, v]) => ({ Path, FileFunction: v.match(/TF\.FileFunction,([^*]+)/)![1], FilePolarity: v.match(/TF\.FilePolarity,([^*]+)/)![1] })), MaterialStackup: [...(iki ? [{ Type: 'Copper', Thickness: 0.035 * K.bakir, Name: 'F.Cu' }] : []), { Type: 'Dielectric', Thickness: 1.51, Material: 'FR4', Name: 'F.Cu/B.Cu' }, { Type: 'Copper', Thickness: 0.035 * K.bakir, Name: 'B.Cu' }] }, null, 2)
}
/** Dizgi makinesi için parça merkezleri (alttan ölçülür) */
export function dizgi(b: Pcb): string { return ['Designator,Val,Package,Mid X,Mid Y,Rotation,Layer', ...b.feet.filter(f => f.sm).map(f => { const q = footBox(f); return [f.ref, tir(f.val), f.kilif, ((q.x0 + q.x1) / 2).toFixed(3), (b.h - (q.y0 + q.y1) / 2).toFixed(3), (360 - f.rot) % 360, f.alt ? 'bottom' : 'top'].join(',') })].join('\r\n') }
/** Evde baskı için gerçek boyutlu (1:1) SVG. Alt yüz, kâğıttan aktarınca düz çıksın diye olduğu gibi (üstten bakış) basılır. */
export function baskiSvg(b: Pcb, kat: 0 | 1, ayna: boolean): string {
  const s = (p: { x: number; y: number; w: number; h: number; sk: 'o' | 'r' }) => `<rect x="${p.x - p.w / 2}" y="${p.y - p.h / 2}" width="${p.w}" height="${p.h}" rx="${p.sk === 'o' ? Math.min(p.w, p.h) / 2 : 0}"/>`, C = (r: number, x: number, y: number) => `<circle cx="${x}" cy="${y}" r="${r}"/>`
  const cz = (T: { x1: number; y1: number; x2: number; y2: number; w: number }[]) => T.map(t => `<line x1="${t.x1}" y1="${t.y1}" x2="${t.x2}" y2="${t.y2}" stroke-width="${t.w}"/>`).join('')
  const P = b.pads.filter(p => katta(p, kat)), T = b.tracks.filter(t => t.layer === kat)
  const pour = b.dolgu.filter(q => q.kat === kat).map(d => `<path d="${dolguYolu(d)}" fill-rule="evenodd" stroke="#000" stroke-width="${DOLGU_CIZGI}" stroke-linejoin="round"/><g stroke="#000">${kolListe(b, d).map(k => `<line x1="${k.s[0]}" y1="${k.s[1]}" x2="${k.s[2]}" y2="${k.s[3]}" stroke-width="${k.w}"/>`).join('')}</g>`).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${b.w}mm" height="${b.h}mm" viewBox="0 0 ${b.w} ${b.h}"><rect width="100%" height="100%" fill="#fff"/><g${ayna ? ` transform="translate(${b.w} 0) scale(-1 1)"` : ''}>${pour}<g stroke="#000" stroke-linecap="round">${cz(T)}</g>${b.vias.map(v => C(v.w / 2, v.x, v.y)).join('')}${P.map(s).join('')}<g fill="#fff">${[...P.filter(p => p.drill), ...b.vias].map(p => C(Math.min(p.drill / 2, 0.35), p.x, p.y)).join('')}${b.delikler.map(e => C(0.35, e.x, e.y)).join('')}</g><polygon points="${cerceve(b).map(p => p.join()).join(' ')}" fill="none" stroke="#000" stroke-width="0.1"/></g></svg>`
}
