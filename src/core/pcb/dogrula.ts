/** Uygulamanın DRC ve bağlantı koduna hiç güvenmeyen denetçi: Gerber ve delik dosyalarını okuyup bakırı noktalara boyar, birbirine değen bakırı bulur. */
import type { Pad } from './tip'
export interface Bakir { g: number; W: number; H: number; kat: Uint8Array[]; al(kat: number, x: number, y: number): number; parca: number; et: Int32Array[]; kok(i: number): number }
export function bakirOku(f: Record<string, string>, w: number, h: number, g = 0.05, ic: [Pad, Pad][] = []): Bakir {
  const W = Math.ceil(w / g) + 2, H = Math.ceil(h / g) + 2, kat = ['F_Cu', 'B_Cu'].map(k => { const s = Object.entries(f).find(([a]) => a.includes(k))?.[1]; return s ? boya(s, W, H, g) : new Uint8Array(W * H) })
  const et = kat.map(() => new Int32Array(W * H)), P: number[] = [0], bul = (i: number) => { while (P[i] !== i) i = P[i] = P[P[i]]; return i }
  kat.forEach((K, L) => { const E = et[L], q: number[] = []; for (let i = 0; i < K.length; i++) if (K[i] && !E[i]) { const n = P.length; P.push(n); E[i] = n; q.push(i); while (q.length) { const j = q.pop()!; for (const z of [j + 1, j - 1, j + W, j - W]) if (z >= 0 && z < K.length && K[z] && !E[z]) { E[z] = n; q.push(z) } } } })
  // kaplamalı delik iki yüzü birleştirir
  const pth = Object.entries(f).find(([a]) => a.endsWith('-PTH.drl'))?.[1] ?? ''; let cap = 0; const T: Record<string, number> = {}
  for (const l of pth.split('\n')) { let m; if ((m = l.match(/^T(\d+)C([\d.]+)/))) T[m[1]] = +m[2]; else if ((m = l.match(/^T(\d+)$/))) cap = T[m[1]] ?? 0; else if ((m = l.match(/^X([-\d.]+)Y([-\d.]+)/))) { const cx = +m[1], cy = +m[2], S = new Set<number>(); for (let a = 0; a < 48; a++) for (const e of [0.02, 0.08]) { const x = Math.round((cx + Math.cos(a * Math.PI / 24) * (cap / 2 + e)) / g), y = Math.round((cy + Math.sin(a * Math.PI / 24) * (cap / 2 + e)) / g); for (const E of et) if (E[y * W + x]) S.add(E[y * W + x]) } const [i, ...d] = [...S]; for (const j of d) P[bul(j)] = bul(i) } }
  const al = (L: number, x: number, y: number) => { const X = Math.round(x / g), Y = Math.round((h - y) / g); for (let r = 0; r < 30; r++) for (const [a, b] of r ? [[r, 0], [-r, 0], [0, r], [0, -r]] : [[0, 0]]) { const e = et[L][(Y + b) * W + X + a]; if (e) return bul(e) } return 0 }
  // kartın kendi içinden birleştirdiği pinler (Uno'da SCL ile A5 gibi)
  for (const [p, q] of ic) { const a = al(1, p.x, p.y), c = al(1, q.x, q.y); if (a && c) P[bul(a)] = bul(c) }
  return { g, W, H, kat, parca: P.length - 1, al, et, kok: bul }
}
function boya(s: string, W: number, H: number, g: number): Uint8Array {
  const K = new Uint8Array(W * H), ap: Record<string, { t: string; a: number; b: number }> = {}; let c: { t: string; a: number; b: number } | null = null, x = 0, y = 0, renk = 1, alan: [number, number][] | null = null
  const kutu = (x0: number, y0: number, x1: number, y1: number, f: (x: number, y: number) => boolean) => { for (let j = Math.max(0, Math.floor(y0 / g)); j <= Math.min(H - 1, Math.ceil(y1 / g)); j++) for (let i = Math.max(0, Math.floor(x0 / g)); i <= Math.min(W - 1, Math.ceil(x1 / g)); i++) if (f(i * g, j * g)) K[j * W + i] = renk }
  const hat = (a: number, b: number, d: number, e: number, r: number) => { const u = d - a, v = e - b, L = u * u + v * v; kutu(Math.min(a, d) - r, Math.min(b, e) - r, Math.max(a, d) + r, Math.max(b, e) + r, (X, Y) => { const t = L ? Math.max(0, Math.min(1, ((X - a) * u + (Y - b) * v) / L)) : 0, p = X - a - t * u, q = Y - b - t * v; return p * p + q * q <= r * r }) }
  for (const l of s.split('\n')) { let m
    if ((m = l.match(/^%ADD(\d+)([CRO]),([\d.]+)(?:X([\d.]+))?\*%/))) ap[m[1]] = { t: m[2], a: +m[3], b: +(m[4] ?? m[3]) }
    else if ((m = l.match(/^%LP([DC])\*%/))) renk = m[1] === 'D' ? 1 : 0
    else if (l === 'G36*') alan = []
    else if (l === 'G37*') { const p = alan!; alan = null; const y0 = Math.min(...p.map(q => q[1])), y1 = Math.max(...p.map(q => q[1])); for (let j = Math.max(0, Math.floor(y0 / g)); j <= Math.min(H - 1, Math.ceil(y1 / g)); j++) { const Y = j * g + 1e-7, X: number[] = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; if ((a[1] > Y) !== (b[1] > Y)) X.push(a[0] + (Y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])) } X.sort((a, b) => a - b); for (let k = 0; k + 1 < X.length; k += 2) for (let i = Math.max(0, Math.ceil(X[k] / g)); i <= Math.min(W - 1, Math.floor(X[k + 1] / g)); i++) K[j * W + i] = renk } }
    else if ((m = l.match(/^D(\d+)\*$/))) c = ap[m[1]]
    else if ((m = l.match(/^X(-?\d+)Y(-?\d+)D0([123])\*$/))) { const X = +m[1] / 1e6, Y = +m[2] / 1e6; if (alan) alan.push([X, Y]); else if (m[3] === '1') hat(x, y, X, Y, c!.a / 2); else if (m[3] === '3') { const { t, a, b } = c!; if (t === 'R') kutu(X - a / 2, Y - b / 2, X + a / 2, Y + b / 2, (p, q) => Math.abs(p - X) <= a / 2 && Math.abs(q - Y) <= b / 2); else { const r = Math.min(a, b) / 2, dx = a / 2 - r, dy = b / 2 - r; hat(X - dx, Y - dy, X + dx, Y + dy, r) } } x = X; y = Y } }
  return K
}
import type { Pcb } from './pcb'
/** Dosyadaki bakırda, ayrı hatlar arasında ölçülen en dar aralık (mm); ölçüm hassasiyeti nokta boyu kadardır */
export function gerberAralik(f: Record<string, string>, w: number, h: number, g = 0.05): number {
  const K = bakirOku(f, w, h, g), R = Math.ceil(0.6 / g); let en = R * R
  for (const L of [0, 1]) { const E = K.et[L]; for (let y = 1; y < K.H - 1; y++) for (let x = 1; x < K.W - 1; x++) { const i = y * K.W + x, e = E[i]; if (!e || (E[i + 1] && E[i + K.W] && E[i - 1] && E[i - K.W])) continue; for (let r = 1; r * r < en; r++) for (const [a, b] of [[r, 0], [0, r]]) for (let q = -r; q <= r; q++) { const X = x + (a || q), Y = y + (b || q); if (X < 0 || Y < 0 || X >= K.W || Y >= K.H) continue; const z = E[Y * K.W + X]; if (z && K.kok(z) !== K.kok(e)) en = Math.min(en, r * r + q * q) } } } return Math.sqrt(en) * g
}
/** Gerber'deki bakırı bağlantı listesiyle karşılaştırır */
export function gerberDenetle(b: Pcb, f: Record<string, string>): { kisa: string[]; kopuk: string[] } {
  const K = bakirOku(f, b.w, b.h, 0.05, b.pads.flatMap(p => p.g ? b.pads.filter(q => q !== p && q.c === p.c && q.g === p.g).map(q => [p, q] as [Pad, Pad]) : [])), kisa: string[] = [], kopuk: string[] = [], sahip = new Map<number, [number, string]>(), ilk = new Map<number, [number, string]>()
  for (const p of b.pads) { const e = K.al(p.smd ? p.kat : 1, p.x, p.y), ad = p.c + '.' + p.p, net = p.net < 0 ? -1000 - b.pads.indexOf(p) : p.net, s = sahip.get(e); if (!e) { kopuk.push(ad + ' bakırsız'); continue } if (s && s[0] !== net) kisa.push(s[1] + ' = ' + ad); else sahip.set(e, [net, ad])
    const o = ilk.get(net); if (!o) ilk.set(net, [e, ad]); else if (o[0] !== e) kopuk.push(o[1] + ' ≠ ' + ad) }
  return { kisa, kopuk }
}
