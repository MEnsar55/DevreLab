import { elkoBoy, fizikOf, fizikVar } from '../fizik'
import { gucHesapla } from '../guc'
import type { Netlist } from '../netlist'
import type { Circuit, PartDef } from '../types'
import type { Foot, PedT } from './tip'
/** Kılıf ölçüleri mm'dir. Yerel başlangıç noktası, devre çizimindeki pinlerin ortasıdır. */
const MM = 0.254
type K = { pads: Omit<PedT, 'net'>[]; w: number; h: number }
const d1 = (p: string, x: number, y: number, cap: number, drill: number, ilk = false, h = cap): Omit<PedT, 'net'> => ({ p, x, y, w: cap, h, sk: ilk ? 'r' : 'o', drill })
const s1 = (p: string, x: number, y: number, w: number, h: number): Omit<PedT, 'net'> => ({ p, x, y, w, h, sk: 'r', drill: 0, smd: true })
const iki = (d: PartDef, ara: number, cap: number, drill: number, w: number, h: number): K => ({ pads: [d1(d.pins[0].n, -ara / 2, 0, cap, drill, true), d1(d.pins[1].n, ara / 2, 0, cap, drill)], w, h })
/** SMD iki uçlu: merkez uzaklığı, ped, gövde */
const CIP: Record<string, [number, number, number, number, number]> = { '0603': [0.8, 0.8, 0.95, 3, 1.5], '0805': [0.95, 1, 1.45, 3.4, 2], '1206': [1.475, 1.15, 1.8, 4.6, 2.3], sod123: [1.65, 0.9, 1.2, 4.7, 2.1], sma: [2, 2.5, 1.8, 7, 3] }
const cip = (d: PartDef, k: string): K => { const [x, w, h, gw, gh] = CIP[k]; return { pads: [s1(d.pins[0].n, -x, 0, w, h), s1(d.pins[1].n, x, 0, w, h)], w: gw, h: gh } }
const sot23 = (a: string, b: string, c: string): K => ({ pads: [s1(a, -0.95, 0.95, 0.6, 1.3), s1(b, 0.95, 0.95, 0.6, 1.3), s1(c, 0, -0.95, 0.6, 1.3)], w: 3.4, h: 3.8 })
const soic = (d: PartDef): K => { const n = d.pins.length, m = n / 2; return { pads: d.pins.map((p, i) => s1(p.n, (i < m ? i : n - 1 - i) * 1.27 - (m - 1) * 0.635, i < m ? 2.475 : -2.475, 0.6, 1.95)), w: m * 1.27 + 0.8, h: 7.4 } }
const sira = (d: PartDef, ara: number, cap: number, drill: number, w: number, h: number): K => ({ pads: d.pins.map((p, i) => d1(p.n, (i - (d.pins.length - 1) / 2) * ara, 0, cap, drill, i === 0)), w, h })
const elko = (d: PartDef, F: number, V: number): K => { const [cap, ara] = elkoBoy(F, V); return iki(d, ara, ara < 2.4 ? 1.5 : 1.7, 0.8, cap + 0.5, cap + 0.5) }
const TUS = (d: PartDef): K => ({ pads: [['1', -2.25, -3.25], ['1b', -2.25, 3.25], ['2', 2.25, -3.25], ['2b', 2.25, 3.25]].map(([n, x, y], i) => d1(n as string, x as number, y as number, 2, 1.1, i === 0)), w: 7, h: 8.6 })
const TUSS = (): K => ({ pads: [['1', -2.25, -3.975], ['1b', -2.25, 3.975], ['2', 2.25, -3.975], ['2b', 2.25, 3.975]].map(([n, x, y]) => s1(n as string, x as number, y as number, 1.3, 1.55)), w: 6.8, h: 10 })
const segment = (d: PartDef): K => ({ pads: d.pins.map((p, i) => d1(p.n, (i % 5 - 2) * 2.54, i < 5 ? -7.62 : 7.62, 1.6, 0.9, i === 0)), w: 13, h: 19.4 })
/** Kart üstüne lehimlenmeyen, kabloyla bağlanan parçalar için bağlantı ucu */
export const KABLOLU = new Set(['konnektor-2', 'konnektor-3', 'konnektor-4', 'konnektor-6', 'konnektor-8', 'usb-guc', 'adaptor-12v', 'pil-18650x2', 'nema17', 'pil-9v', 'pil-aa4', 'lipo', 'guc-kaynagi', 'dc-motor', 'fan', 'servo', 'keypad', 'sinyal-uretec', 'voltmetre', 'ampermetre', 'neopixel', 'role', 'step-motor', 'toprak-nem', 'adaptor-24v', 'vana', 'pompa', 'yuk', 'can-motor', 'basinc-sensoru'])
const kabloyla = (d: PartDef, k: string) => KABLOLU.has(d.id) || !!d.kablolu || k === 'kablolu' || k === 'klemens'
function ozel(d: PartDef, k: string, pr: Record<string, any>): K | null {
  if (kabloyla(d, k) && !KABLOLU.has(d.id)) return k === 'klemens' ? sira(d, 5.08, 2.6, 1.3, d.pins.length * 5.08 + 0.5, 8.5) : sira(d, 2.54, 1.7, 1, d.pins.length * 2.54, 2.54)
  if (CIP[k]) return cip(d, k); if (k === 'soic') return soic(d)
  if (k === 'sot23') return d.id === 'nmos' || d.id === 'pmos' ? sot23('G', 'S', 'D') : sot23('B', 'E', 'C')
  if (k === 'sot223') return { pads: [...['GND', 'OUT', 'IN'].map((n, i) => s1(n, (i - 1) * 2.3, 3.15, 1.5, 2)), s1('OUT', 0, -3.15, 3.8, 2)], w: 7.2, h: 8.8 }
  switch (d.id) {
    case 'sigorta': return iki(d, 5.08, 2, 1.1, 8.5, 4)
    case 'kristal': return iki(d, 4.88, 1.6, 0.8, 11.5, 5)
    case 'ams1117': return sira(d, 2.54, 1.8, 1.1, 10.4, 5)
    case 'pil-cr2032': return iki(d, 20, 2.4, 1.3, 24, 21)
    case 'buton': return k === 'smd' ? TUSS() : TUS(d)
    case 'direnc': case 'diyot': case 'zener': case 'schottky': return iki(d, 10.16, 1.6, d.id === 'direnc' ? 0.8 : 1, 12.2, 3.2)
    case 'bobin': return iki(d, 10.16, 1.8, 0.9, 12.4, 5)
    case 'led': case 'fotodiyot': case 'ir-led': return iki(d, 2.54, 1.6, 0.9, 6.2, 6.2)
    case 'rgb-led': return sira(d, 2.54, 1.6, 0.9, 10, 6.2)
    case 'npn': case 'pnp': case 'lm35': case 'tmp36': case 'ds18b20': return sira(d, 2.54, 1.6, 0.8, 7.6, 5)
    case 'kondansator': return iki(d, 5, 1.6, 0.8, 7, 3.2)
    case 'elektrolitik': return elko(d, pr.deger, pr.gerilim)
    case 'ldr': return iki(d, 3.4, 1.6, 0.8, 5.6, 4.6)
    case 'ntc': return iki(d, 2.54, 1.6, 0.8, 5, 3)
    case 'buzzer': return iki(d, 7.6, 2, 1, 12.6, 12.6)
    case 'yedi-segment': return segment(d)
    case 'potansiyometre': return k === 'pot16' ? sira(d, 5, 2.4, 1.3, 17, 8) : sira(d, 2.54, 1.6, 0.8, 9.8, 5.2)
    case 'anahtar': return sira(d, 2.54, 1.7, 0.95, 9, 4)
    case 'nmos': case 'pmos': case '7805': case 'lm317': return { pads: d.pins.map((p, i) => d1(p.n, (i - 1) * 2.54, 0, 1.8, 1.1, i === 0, 2.4)), w: 10.4, h: 5 }
  }
  if (KABLOLU.has(d.id) || d.kablolu) return k === 'klemens' ? sira(d, 5.08, 2.6, 1.3, d.pins.length * 5.08 + 0.5, 8.5) : sira(d, 2.54, 1.7, 1, d.pins.length * 2.54, 2.54)
  return null
}
/** İki sıra pinli modülün gerçek ölçüsü: sıra aralığı parçanın ayarından, gövde ölçü tablosundan gelir. tam: breadboard deliklerine yuvarlar */
export function gercekPin(d: PartDef, props: Record<string, any>, tam = false): PartDef {
  const mm = Number(props.sira); if (!d.props.sira || !(mm > 0)) return d; const s = tam ? Math.max(3, Math.round(mm / 2.54)) * 10 : mm / MM, F = fizikOf(d, props), xs = d.pins.map(p => p.x), ys = d.pins.map(p => p.y), y0 = Math.min(...ys), x0 = Math.min(...xs), gx = Math.max(...xs) - x0, w = Math.max(F.en / MM, gx + 8), h = Math.max(F.boy / MM, s + 8)
  const Y = tam ? Math.round : (v: number) => v, dx = Y((w - gx) / 2), dy = Y((h - s) / 2); return { ...d, w: Y(w), h: Y(h), pins: d.pins.map(p => ({ ...p, x: p.x - x0 + dx, y: p.y === y0 ? dy : dy + s })) }
}
/** Modülün gerçek gövdesi, çizim biriminde ve çizimin eksenlerinde: pin sırası gövdenin kenarından 2 mm içeridedir. Çizim zaten gerçeğe yakınsa ya da ölçü bilinmiyorsa null */
export function gercekKutu(d: PartDef, props: Record<string, any>): [number, number, number, number] | null {
  if (d.mm || d.kat === 'Entegreler' || d.props.sira && !d.custom || !(d.fizik?.en || !d.custom && fizikVar(d.id)) || !d.pins.length) return null
  const F = fizikOf(d, props), W = F.en / MM, H = F.boy / MM, xs = d.pins.map(p => p.x), ys = d.pins.map(p => p.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, P = 8
  if (d.board) { const w = Math.max(W, d.w), h = Math.max(H, d.h); return w > d.w + 4 || h > d.h + 4 ? [cx - w / 2, (d.h - h) / 2, cx + w / 2, (d.h + h) / 2] : null }
  if (Math.abs(d.w - W) < 6 && Math.abs(d.h - H) < 6) return null
  const [a, b] = y0 === y1 && x0 !== x1 ? y0 > d.h / 2 ? [y0 + P - H, y0 + P] : [y0 - P, y0 - P + H] : [cy - H / 2, cy + H / 2], [c, e] = x0 === x1 && y0 !== y1 ? x0 > d.w / 2 ? [x0 + P - W, x0 + P] : [x0 - P, x0 - P + W] : [cx - W / 2, cx + W / 2]
  return [Math.min(c, x0 - 4), Math.min(a, y0 - 4), Math.max(e, x1 + 4), Math.max(b, y1 + 4)]
}
/** Parçayı gerçek gövdesinin ölçüsüne getirir; kx, ky: yeni eksenlerin çizimin eksenlerine göre kayması */
export function boyutlu(d: PartDef, props: Record<string, any>): { d: PartDef; kx: number; ky: number } | null { const g = gercekKutu(d, props); if (!g) return null; const kx = Math.floor(g[0]), ky = Math.floor(g[1]); return { kx, ky, d: { ...d, w: Math.ceil(g[2]) - kx, h: Math.ceil(g[3]) - ky, pins: d.pins.map(p => ({ ...p, x: p.x - kx, y: p.y - ky })) } } }
export { elkoBoy }
const orta = (v: number[]) => (Math.min(...v) + Math.max(...v)) / 2
export function footprints(cc: Circuit, nl: Netlist): Foot[] {
  const cnt: Record<string, number> = {}, G = gucHesapla(cc, nl); for (const n of nl.nets) n.akim = G.net.get(n.id); const girisli = (f: Foot, d: PartDef, pr: Record<string, any>): Foot => { const kl = f.ref[0] === 'J' && f.kilif === 'klemens'; if (kl) f.giris = [{ ad: 'klemens', r: [f.ox, f.oy + f.h, f.ox + f.w, f.oy + f.h + 12] }]; else if (d.board) { const F = fizikOf(d, pr), dx = f.ox + (f.w - F.en) / 2, dy = f.oy + (f.h - F.boy) / 2; f.giris = F.soketler?.map(s => { const g = s.gen / 2, q = s.kenar === 'ust' ? [s.konum - g, -s.bosluk, s.konum + g, 0] : s.kenar === 'alt' ? [s.konum - g, F.boy, s.konum + g, F.boy + s.bosluk] : s.kenar === 'sol' ? [-s.bosluk, s.konum - g, 0, s.konum + g] : [F.en, s.konum - g, F.en + s.bosluk, s.konum + g]; return { ad: s.ad, r: [q[0] + dx, q[1] + dy, q[2] + dx, q[3] + dy] } }) } return f }
  const akimli = (f: Foot) => { const kul = new Set<string>(); for (const p of f.pads) { const i = G.pin.get(f.c + '.' + p.p); if (i && !kul.has(p.p)) { kul.add(p.p); p.akim = i } } return f }
  return cc.comps.filter(c => c.type !== 'breadboard').map(c => {
    const d = gercekPin(cc.defs.get(c.id)!, c.props), kl0 = String(c.props.kilif ?? 'delikli'), /* pin başlığı yaklaşık 2,5 A taşır: fazlasında kablo vidalı klemense bağlanır */ kl = kl0 === 'kablolu' && d.pins.some(p => Math.abs(G.pin.get(c.id + '.' + p.n) ?? 0) > 2.5) ? 'klemens' : kl0, rf = kabloyla(d, kl) ? 'J' : d.ref, ref = rf + (cnt[rf] = (cnt[rf] || 0) + 1), z = ozel(d, kl, c.props), net = (p: string) => nl.at(c.id, p), g = new Map(d.pins.map(p => [p.n, p.g]))
    let pads: PedT[], w: number, h: number, ox: number, oy: number
    if (z) { const cx = orta(d.pins.map(p => p.x)) * MM, cy = orta(d.pins.map(p => p.y)) * MM; pads = z.pads.map(p => ({ ...p, x: +(p.x + cx).toFixed(4), y: +(p.y + cy).toFixed(4), net: net(p.p), g: g.get(p.p) })); w = z.w; h = z.h; ox = cx - w / 2; oy = cy - h / 2 }
    else {
      const [cap, dr] = d.board ? [1.7, 1] : d.kat === 'Entegreler' ? [1.6, 0.8] : [1.7, 0.95]
      pads = d.pins.map((p, i) => { const m = d.mm?.pins?.[p.n]; return { p: p.n, x: m ? m[0] : p.x * MM, y: m ? m[1] : p.y * MM, w: cap, h: cap, sk: i === 0 ? 'r' as const : 'o' as const, drill: dr, net: net(p.n), g: p.g } })
      const gk = gercekKutu(d, c.props); w = gk ? (gk[2] - gk[0]) * MM : d.mm?.w ?? d.w * MM; h = gk ? (gk[3] - gk[1]) * MM : d.mm?.h ?? d.h * MM; if (gk) { ox = gk[0] * MM; oy = gk[1] * MM } else { const x0 = Math.min(0, ...pads.map(p => p.x - 1)), y0 = Math.min(0, ...pads.map(p => p.y - 1)), x1 = Math.max(w, ...pads.map(p => p.x + 1)), y1 = Math.max(h, ...pads.map(p => p.y + 1)); ox = x0; oy = y0; w = x1 - x0; h = y1 - y0 }
    }
    const v = c.props.deger; return girisli(akimli({ c: c.id, ref, val: v !== undefined ? String(v) : d.ad, x: 0, y: 0, rot: 0, pads, w, h, ox, oy, type: d.id, kilif: kl, sm: pads.every(p => p.smd), ...(d.kat === 'Entegreler' ? { ic: true } : {}), ...(!z && d.kat !== 'Entegreler' && fizikOf(d, c.props).kaynak === 'tahmin' ? { tahmin: [+w.toFixed(1), +h.toFixed(1)] as [number, number] } : {}), ...(d.board ? { kart: true } : {}) }), d, c.props)
  })
}
