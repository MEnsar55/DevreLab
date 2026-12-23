import type { Pad, Track } from './tip'
export type Sg = [number, number, number, number]
export const pd = (x: number, y: number, a: number, b: number, c: number, d: number) => { const u = c - a, v = d - b, L = u * u + v * v, t = L ? Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / L)) : 0; return Math.hypot(x - a - t * u, y - b - t * v) }
const yon = (a: number, b: number, c: number, d: number, e: number, f: number) => { const q = (c - a) * (f - b) - (d - b) * (e - a); return Math.abs(q) < 1e-9 ? 0 : Math.sign(q) }
const kesis = (p: Sg, q: Sg) => { const a = yon(p[0], p[1], p[2], p[3], q[0], q[1]), b = yon(p[0], p[1], p[2], p[3], q[2], q[3]), c = yon(q[0], q[1], q[2], q[3], p[0], p[1]), d = yon(q[0], q[1], q[2], q[3], p[2], p[3]); return a * b < 0 && c * d < 0 }
/** İki doğru parçası arası uzaklık */
export const sd = (p: Sg, q: Sg) => kesis(p, q) ? 0 : Math.min(pd(p[0], p[1], ...q), pd(p[2], p[3], ...q), pd(q[0], q[1], ...p), pd(q[2], q[3], ...p))
/** Yuvarlatılmış dikdörtgen: çekirdek yarı boyları + yarıçap */
export interface Sekil { x: number; y: number; a: number; b: number; r: number }
export const sekil = (p: { x: number; y: number; w: number; h: number; sk: 'o' | 'r' }): Sekil => { const r = p.sk === 'o' ? Math.min(p.w, p.h) / 2 : 0; return { x: p.x, y: p.y, a: p.w / 2 - r, b: p.h / 2 - r, r } }
export const daire = (x: number, y: number, cap: number): Sekil => ({ x, y, a: 0, b: 0, r: cap / 2 })
/** Noktanın şeklin kenarına uzaklığı (içerideyse eksi) */
export const nokUz = (s: Sekil, x: number, y: number) => { const dx = Math.abs(x - s.x) - s.a, dy = Math.abs(y - s.y) - s.b; return (dx > 0 || dy > 0 ? Math.hypot(Math.max(0, dx), Math.max(0, dy)) : Math.max(dx, dy)) - s.r }
const kenarlar = (s: Sekil): Sg[] => { const { x, y, a, b } = s; return a < 1e-9 && b < 1e-9 ? [[x, y, x, y]] : a < 1e-9 || b < 1e-9 ? [[x - a, y - b, x + a, y + b]] : [[x - a, y - b, x + a, y - b], [x + a, y - b, x + a, y + b], [x + a, y + b, x - a, y + b], [x - a, y + b, x - a, y - b]] }
export const segUz = (s: Sekil, q: Sg) => { if (Math.abs(q[0] - s.x) <= s.a && Math.abs(q[1] - s.y) <= s.b) return -s.r; let m = Infinity; for (const k of kenarlar(s)) m = Math.min(m, sd(k, q)); return m - s.r }
export const sekUz = (s: Sekil, t: Sekil) => { const dx = Math.max(0, Math.abs(s.x - t.x) - s.a - t.a), dy = Math.max(0, Math.abs(s.y - t.y) - s.b - t.b); return Math.hypot(dx, dy) - s.r - t.r }
export const sg = (t: Track): Sg => [t.x1, t.y1, t.x2, t.y2]
export const katta = (p: Pad, l: number) => !p.smd || p.kat === l
export const don = (x: number, y: number, r: number): [number, number] => r === 90 ? [-y, x] : r === 180 ? [-x, -y] : r === 270 ? [y, -x] : [x, y]
/** Birleşim-bul */
export class Kume { p: Int32Array; constructor(n: number) { const p = this.p = new Int32Array(n); for (let i = 0; i < n; i++) p[i] = i } bul(i: number): number { while (this.p[i] !== i) { this.p[i] = this.p[this.p[i]]; i = this.p[i] } return i } kat(a: number, b: number) { this.p[this.bul(a)] = this.bul(b) } }
