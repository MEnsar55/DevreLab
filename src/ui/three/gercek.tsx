/** Gerçek görünüm: kartın bakırı, yazısı ve üstündeki parçalarla; 3B görünüm, Sistem ve şekil düzenleyicisi aynı modelleri kullanır */
import * as T from 'three'
import { fizikOf } from '../../core/fizik'
import { boyutlu, gercekPin } from '../../core/pcb/kilif'
import { dolguYolu, silk } from '../../core/pcb/gerber'
import { parcaBoyu } from '../../core/pcb/kart3b'
import { footBox, type Pcb } from '../../core/pcb/pcb'
import type { Foot } from '../../core/pcb/tip'
import type { Circuit } from '../../core/types'
import { ozelCizim } from '../draw'
import { boxM, build3D, cyl, dispose, mat, type P3 } from './parts3d'
/** Yansımalar için ışıklı oda. Işığı önceden boyanmış düz yüzeylerdir: hazır oda gerçek ışık hesabıyla açılışta 1 saniye bekletiyordu */
export function oda(): T.Scene {
  const s = new T.Scene(), renk = (v: number) => { const m = new T.MeshBasicMaterial({ side: T.DoubleSide }); m.color.setScalar(v); return m }, G = new T.BoxGeometry(), kutu = (m: T.Material | T.Material[], p: number[], b: number[]) => { const o = new T.Mesh(G, m); o.position.fromArray(p); o.scale.fromArray(b); s.add(o) }
  kutu([0.55, 0.55, 1.5, 0.35, 0.55, 0.55].map(renk), [-0.76, 9.7, 0.72], [31.7, 28.3, 28.6]); for (const [x, y, z, a, b, c] of [[-10.9, -1.6, 1.8, 2.3, 7.4, 4], [-5.6, -4.3, -0.8, 2, 2.5, 4.5], [6.2, -2, -8, 3.2, 5, 3.6], [8, -3.6, 7, 2.6, 3.6, 3]]) kutu(renk(0.3), [x, y, z], [a, b, c])
  for (const [v, x, y, z, a, b, c] of [[50, -16.1, 11, 8.2, 0.1, 2.4, 2.7], [50, -16.1, 14.5, -8.2, 0.1, 2.4, 2.8], [17, 14.9, 8.7, -1.8, 0.15, 4.3, 6.3], [43, -0.5, 5.4, 14.5, 4.4, 5.4, 0.1], [20, 3.2, 8.1, -14.1, 4.4, 4, 0.1], [100, 0, 16.5, 0, 1, 0.1, 1]]) kutu(renk(v), [x, y, z], [a, b, c]); return s
}
/** Modellerin birimi pin aralığıdır (2,54 mm), y yukarı */
const k = 1 / 2.54, y = 0.8
export const KART_UST = y + 0.32
/** Kartın kendisi: bakır, lehim maskesi, delikler ve yazı */
export function kartLevha(pcb: Pcb): T.Mesh {
  const cv = (side: 0 | 1) => { const q = Math.min(24, 3000 / Math.max(pcb.w, pcb.h)), c = document.createElement('canvas'); c.width = pcb.w * q; c.height = pcb.h * q; const x = c.getContext('2d')!; if (side) { x.translate(0, c.height); x.scale(q, -q) } else x.scale(q, q); x.fillStyle = '#0c5a34'; x.fillRect(0, 0, pcb.w, pcb.h); x.lineCap = 'round'; x.fillStyle = x.strokeStyle = '#11693e'; for (const d of pcb.dolgu) if (d.kat === side) { x.lineWidth = 0.2; const y = new Path2D(dolguYolu(d)); x.fill(y, 'evenodd'); x.stroke(y) } x.strokeStyle = '#17834d'; for (const t of pcb.tracks) if (t.layer === side) { x.lineWidth = t.w; x.beginPath(); x.moveTo(t.x1, t.y1); x.lineTo(t.x2, t.y2); x.stroke() } x.fillStyle = '#d9c07a'; for (const p of pcb.pads) if (!p.smd || p.kat === side) { x.beginPath(); x.roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, p.sk === 'o' ? Math.min(p.w, p.h) / 2 : 0); x.fill() } x.fillStyle = '#111'; for (const p of [...pcb.pads.filter(p => p.drill), ...pcb.vias, ...pcb.delikler.map(d => ({ x: d.x, y: d.y, drill: d.d }))]) { x.beginPath(); x.arc(p.x, p.y, p.drill / 2, 0, 7); x.fill() } x.strokeStyle = '#f3f1e8'; for (const l of silk(pcb, side)) { x.lineWidth = l[4]; x.beginPath(); x.moveTo(l[0], l[1]); x.lineTo(l[2], l[3]); x.stroke() } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 16; return new T.MeshStandardMaterial({ map: t, roughness: 0.35 }) }
  const e = mat('#0c5a34'); return boxM(pcb.w * k, 0.63, pcb.h * k, [e, e, cv(0), cv(1), e, e], pcb.w * k / 2, y, pcb.h * k / 2)
}
/** Yüzey montajlı parça, pin başlığı ya da klemens; ötekiler kendi modelini kullanır (null) */
export function kartEk(f: Foot, cc: Circuit): T.Object3D | null {
  const d = cc.defs.get(f.c)!, top = KART_UST
  if (f.sm) {const q = footBox(f), W = (q.x1 - q.x0) * k, D = (q.y1 - q.y0) * k, ic = f.kilif === 'soic', hh = ic ? 0.6 : 0.35, m = boxM(W * (ic ? 0.96 : 0.62), hh, D * (ic ? 0.5 : 0.62), mat(d.id === 'led' ? '#f3e9c0' : d.id === 'kondansator' ? '#b08a5a' : '#17191c'), (q.x0 + q.x1) / 2 * k, f.alt ? y - 0.32 - hh / 2 : top + hh / 2, (q.y0 + q.y1) / 2 * k); return m }
  if (!f.ref.startsWith('J')) return null; const g = new T.Group(); const kl = f.kilif === 'klemens', cx = (f.ox + f.w / 2) * k, cz = (f.oy + f.h / 2) * k; if (kl) { g.add(boxM(f.w * k, 3.9, f.h * k, mat('#1f8a4c'), cx, 1.95, cz)); f.pads.forEach(p => g.add(cyl(0.62, 0.12, mat('#c9ced5', 0.3, 0.8), p.x * k, 3.95, cz, 0.62, 16), boxM(0.95, 0.07, 0.16, mat('#4a4f57'), p.x * k, 4.03, cz), boxM(1.3, 1.5, 0.12, mat('#0d2416'), p.x * k, 1.2, (f.oy + f.h) * k))) } else g.add(boxM(f.w * k, 1, f.h * k, mat('#17191c'), cx, 0.5, cz)); f.pads.forEach(p => kl || g.add(cyl(0.13, 3.4, mat('#d3d7dd', 0.3, 0.9), p.x * k, 1.5, p.y * k, 0.13, 8))); g.position.set(f.x * k, top, f.y * k); g.rotation.y = -f.rot * Math.PI / 180; return g
}
export interface Model { /** mm, z yukarı; başlangıç noktası tabanın ortası */ g: T.Group; canli: { id: string; p: P3 }[] }
const dik = (ic: T.Object3D, x: number, z: number, y0: number) => { const g = new T.Group(), e = new T.Group(); e.rotation.x = Math.PI / 2; e.scale.setScalar(2.54); ic.position.set(-x, -y0, -z); e.add(ic); g.add(e); return g }
const sinirY = (o: T.Object3D) => { const B = new T.Box3(), b = new T.Box3(); o.updateMatrixWorld(true); o.traverse(q => { if ((q as T.Mesh).isMesh) { b.setFromObject(q, false); B.union(b) } }); return B }
/** Tabanı en geniş parça: modelin kendisi. Kulak, kol, pin ve kablo ölçüyü bozmasın */
const anaGovde = (g: T.Object3D) => { let G = new T.Box3(), en = 0; g.updateMatrixWorld(true); g.traverse(q => { if (!(q as T.Mesh).isMesh) return; const b = new T.Box3().setFromObject(q), s = b.getSize(new T.Vector3()), v = s.x * s.z + s.y * 0.01; if (v > en) { en = v; G = b } }); return G }
/** Kart, üstündeki parçalarla. Parçaların yüksekliği çarpışma hesabındakiyle aynıdır */
export function gercekKart(pcb: Pcb, cc: Circuit, ciz: () => void): Model {
  const ic = new T.Group(), canli: Model['canli'] = []; ic.add(kartLevha(pcb))
  for (const f of pcb.feet) { const e = kartEk(f, cc); if (e) { e.userData.parca = f.c; ic.add(e); continue } const c = cc.comps.find(q => q.id === f.c)!, d = gercekPin(cc.defs.get(f.c)!, c.props), bo = ozelCizim(d) ? null : boyutlu(d, c.props), P = build3D(bo?.d ?? d, c.props, ciz), o = new T.Group(), u = new T.Group(); if (bo) P.g.position.set(bo.kx / 10, 0, bo.ky / 10); u.add(P.g)
    // kartın altı baskı devrenin 2,5 mm üstünde, tepesi hesaptaki yükseklikte dursun
    const B = sinirY(P.g), h = parcaBoyu(f, cc).h * k, alt = d.board ? anaGovde(P.g).min.y : 0, bas = d.board ? 2.5 * k : 0, s = (h - bas) / (B.max.y - alt); if (B.max.y > 0.3 && s > 0.3 && s < 2.6) u.scale.y = s; u.position.y = bas - alt * u.scale.y
    o.add(u); o.position.set(f.x * k, f.alt ? y - 0.32 : KART_UST, f.y * k); if (f.alt) o.rotation.set(Math.PI, 0, 0); else o.rotation.y = -f.rot * Math.PI / 180; o.userData.parca = f.c; ic.add(o); canli.push({ id: f.c, p: P }) }
  return { g: dik(ic, pcb.w * k / 2, pcb.h * k / 2, y - 0.315), canli }
}
/** Karta oturmayan parça: ana gövdesi gerçek en ve boyuna, tepesi gerçek yüksekliğine getirilir */
export function gercekParca(id: string, cc: Circuit, ciz: () => void): Model | null {
  const c = cc.comps.find(q => q.id === id), d0 = cc.defs.get(id); if (!c || !d0) return null; const d = gercekPin(d0, c.props), F = fizikOf(d0, c.props), bo = ozelCizim(d) ? null : boyutlu(d, c.props), P = build3D(bo?.d ?? d, c.props, ciz), B = sinirY(P.g); if (B.isEmpty()) return null
  const G = anaGovde(P.g), s = G.getSize(new T.Vector3()), m = G.getCenter(new T.Vector3()), w = new T.Group(), ol = new T.Group(), sx = F.en * k / Math.max(s.x, 0.05), sz = F.boy * k / Math.max(s.z, 0.05), sy = F.yukseklik * k / Math.max(B.max.y - B.min.y, 0.05), uygun = (v: number, en: number) => v > en && v < 2.5
  if (!uygun(sx, 0.4) || !uygun(sz, 0.4) || !uygun(sy, 0.2)) return { g: dik(kasa(d0.ad, d0.renk ?? '#3a4048', F.en * k, F.yukseklik * k, F.boy * k), 0, 0, 0), canli: [] }
  ol.add(P.g); ol.scale.set(sx, sy, sz); w.add(ol); return { g: dik(w, m.x * sx, m.z * sz, B.min.y * sy), canli: [{ id, p: P }] }
}
/** Ayrıntılı modeli olmayan ya da modeli gerçek boyuna uymayan parça: gerçek ölçüsünde, üstünde adı yazan gövde */
function kasa(ad: string, renk: string, w: number, h: number, d: number): T.Group {
  const c = document.createElement('canvas'), q = Math.min(64, 1024 / Math.max(w, d)); c.width = Math.max(8, w * q); c.height = Math.max(8, d * q); const x = c.getContext('2d')!, don = d > w * 1.4, L = don ? c.height : c.width, S = don ? c.width : c.height; x.fillStyle = renk; x.fillRect(0, 0, c.width, c.height); x.translate(c.width / 2, c.height / 2); if (don) x.rotate(-Math.PI / 2); x.fillStyle = '#f4f4f0'; x.fillRect(-L * 0.44, -S * 0.22, L * 0.88, S * 0.44); x.fillStyle = '#23272b'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '600 100px "Segoe UI",sans-serif'; x.font = `600 ${Math.min(S * 0.3, 100 * L * 0.8 / x.measureText(ad).width)}px "Segoe UI",sans-serif`; x.fillText(ad, 0, 0)
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const e = mat(renk, 0.55), g = new T.Group(); g.add(boxM(w, h, d, [e, e, new T.MeshStandardMaterial({ map: t, roughness: 0.5 }), e, e, e], 0, h / 2, 0)); return g
}
/** Yansımalı ışık: plastik, metal ve lehim gerçekteki gibi parlar */
export function isikla(r: T.WebGLRenderer, sc: T.Scene, guc = 0.5): () => void { const pm = new T.PMREMGenerator(r), o = oda(), t = pm.fromScene(o); sc.environment = t.texture; sc.environmentIntensity = guc; sc.environmentRotation.set(Math.PI / 2, 0, 0); return () => { t.dispose(); pm.dispose(); sc.environment = null; o.traverse(q => { const m = q as T.Mesh; m.geometry?.dispose?.(); (m.material as T.Material)?.dispose?.() }) } }
/** Sahnedeki modellerin deposu: devre değişmedikçe yeniden kurulmaz, açık devrede canlı kalır */
export class Modeller {
  private m = new Map<string, Model | null>(); private cc: unknown; private pcb: unknown
  constructor(private ciz: () => void) { }
  al(id: string, cc: Circuit, pcb: Pcb | null): T.Group | null { if (cc !== this.cc || pcb !== this.pcb) { this.birak(); this.cc = cc; this.pcb = pcb } if (!this.m.has(id)) this.m.set(id, id === 'pcb' ? pcb && gercekKart(pcb, cc, this.ciz) : gercekParca(id, cc, this.ciz)); return this.m.get(id)?.g ?? null }
  /** Benzetim çalışırken LED, ekran ve motorları günceller */
  tazele(bak: (id: string) => any, giris: (id: string, k: string) => any) { for (const m of this.m.values()) for (const { id, p } of m?.canli ?? []) p.upd?.(bak(id), (k: string) => giris(id, k)) }
  /** Sahne boşaltılırken modeller silinmesin diye yerinden alır */
  ayir() { for (const m of this.m.values()) m?.g.removeFromParent() }
  birak() { this.ayir(); for (const m of this.m.values()) if (m) dispose(m.g); this.m.clear() }
}
