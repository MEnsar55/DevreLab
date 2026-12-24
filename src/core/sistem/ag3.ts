/** Üçgen ağları: STL ve GLB okuma/yazma. Birim mm, z yukarı. Üçgen başına 9 sayı. */
export type Tri = Float32Array
export type V3 = [number, number, number]
export interface Sinir { a: V3; b: V3 }
export const sinir = (t: Tri): Sinir => { const a: V3 = [1e9, 1e9, 1e9], b: V3 = [-1e9, -1e9, -1e9]; for (let i = 0; i < t.length; i++) { const k = i % 3; if (t[i] < a[k]) a[k] = t[i]; if (t[i] > b[k]) b[k] = t[i] } return { a, b } }
export const BIRIM: Record<string, number> = { mm: 1, cm: 10, m: 1000, inc: 25.4, inch: 25.4, in: 25.4 }
export function stlOku(buf: ArrayBuffer): Tri {
  const v = new DataView(buf), n = buf.byteLength >= 84 ? v.getUint32(80, true) : 0
  if (n && 84 + n * 50 <= buf.byteLength && 84 + n * 50 + 1024 > buf.byteLength) { const o = new Float32Array(n * 9); for (let i = 0; i < n; i++) for (let k = 0; k < 9; k++) o[i * 9 + k] = v.getFloat32(84 + i * 50 + 12 + k * 4, true); return denetle(o) }
  const s = new TextDecoder().decode(buf), o: number[] = []; if (!/^\s*solid/i.test(s)) throw Error('Dosya STL biçiminde değil.')
  for (const m of s.matchAll(/vertex\s+(\S+)\s+(\S+)\s+(\S+)/gi)) o.push(+m[1], +m[2], +m[3]); return denetle(Float32Array.from(o.slice(0, o.length - o.length % 9)))
}
const denetle = (t: Tri) => { if (!t.length) throw Error('Dosyada üçgen bulunamadı.'); for (let i = 0; i < t.length; i++) if (!Number.isFinite(t[i])) throw Error('Dosyada geçersiz sayı var.'); return t }
type M4 = number[]
const carp4 = (a: M4, b: M4): M4 => { const o = Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o }
const trs = (n: any): M4 => { if (n.matrix) return n.matrix; const [x, y, z, w] = n.rotation ?? [0, 0, 0, 1], [a, b, c] = n.scale ?? [1, 1, 1], [p, q, r] = n.translation ?? [0, 0, 0]; return [(1 - 2 * (y * y + z * z)) * a, 2 * (x * y + z * w) * a, 2 * (x * z - y * w) * a, 0, 2 * (x * y - z * w) * b, (1 - 2 * (x * x + z * z)) * b, 2 * (y * z + x * w) * b, 0, 2 * (x * z + y * w) * c, 2 * (y * z - x * w) * c, (1 - 2 * (x * x + y * y)) * c, 0, p, q, r, 1] }
/** GLB metre ve y yukarıdır; sonuç mm ve z yukarı */
export function glbOku(buf: ArrayBuffer): Tri {
  const v = new DataView(buf); if (buf.byteLength < 20 || v.getUint32(0, true) !== 0x46546c67) throw Error('Dosya GLB biçiminde değil.')
  let j: any, bin: DataView | null = null; for (let i = 12; i + 8 <= buf.byteLength;) { const n = v.getUint32(i, true), t = v.getUint32(i + 4, true); if (t === 0x4e4f534a) j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, i + 8, n))); else if (t === 0x004e4942) bin = new DataView(buf, i + 8, n); i += 8 + n }
  if (j?.extensionsRequired?.some((e: string) => /draco|meshopt/i.test(e))) throw Error('Sıkıştırılmış GLB (Draco/Meshopt) açılamıyor; sıkıştırmadan dışa aktar.')
  const oku = (ix: number): number[] => { const a = j.accessors[ix], bv = j.bufferViews[a.bufferView], S = ({ 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 } as any)[a.componentType], c = a.type === 'VEC3' ? 3 : 1, st = bv.byteStride ?? S * c, b0 = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0), o: number[] = [], f = (p: number) => { const d = bin!; switch (a.componentType) { case 5126: return d.getFloat32(p, true); case 5125: return d.getUint32(p, true); case 5123: return d.getUint16(p, true) / (a.normalized ? 65535 : 1); case 5122: return d.getInt16(p, true) / (a.normalized ? 32767 : 1); case 5121: return d.getUint8(p) / (a.normalized ? 255 : 1); default: return d.getInt8(p) / (a.normalized ? 127 : 1) } }; for (let i = 0; i < a.count; i++) for (let k = 0; k < c; k++) o.push(f(b0 + i * st + k * S)); return o }
  const T: number[] = [], gez = (k: number, m: M4) => { const n = j.nodes[k], M = carp4(m, trs(n)); if (n.mesh !== undefined) for (const p of j.meshes[n.mesh].primitives) { if ((p.mode ?? 4) !== 4 || p.attributes?.POSITION === undefined || !bin) continue; const P = oku(p.attributes.POSITION), I = p.indices === undefined ? P.map((_, i) => i).slice(0, P.length / 3) : oku(p.indices); for (const i of I) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], X = M[0] * x + M[4] * y + M[8] * z + M[12], Y = M[1] * x + M[5] * y + M[9] * z + M[13], Z = M[2] * x + M[6] * y + M[10] * z + M[14]; T.push(X * 1000, -Z * 1000, Y * 1000) } } for (const c of n.children ?? []) gez(c, M) }
  const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; for (const k of j?.scenes?.[j.scene ?? 0]?.nodes ?? []) gez(k, I); return denetle(Float32Array.from(T))
}
export function govdeOku(ad: string, buf: ArrayBuffer, birim = 'mm'): Tri {
  if (/\.gl(b|tf)$/i.test(ad)) return glbOku(buf); if (/\.(step|stp)$/i.test(ad)) throw Error('STEP dosyası açılamıyor; CAD programından STL ya da GLB olarak dışa aktar.')
  const t = stlOku(buf), k = BIRIM[birim] ?? 1; if (k !== 1) for (let i = 0; i < t.length; i++) t[i] *= k; return t
}
const normal = (t: Tri, i: number): V3 => { const a = t[i + 3] - t[i], b = t[i + 4] - t[i + 1], c = t[i + 5] - t[i + 2], d = t[i + 6] - t[i], e = t[i + 7] - t[i + 1], f = t[i + 8] - t[i + 2], x = b * f - c * e, y = c * d - a * f, z = a * e - b * d, L = Math.hypot(x, y, z) || 1; return [x / L, y / L, z / L] }
export function stlYaz(P: Tri[]): Uint8Array {
  const n = P.reduce((s, t) => s + t.length / 9, 0), b = new ArrayBuffer(84 + n * 50), v = new DataView(b); new Uint8Array(b).set(new TextEncoder().encode('DevreLab mm')); v.setUint32(80, n, true); let o = 84
  for (const t of P) for (let i = 0; i < t.length; i += 9) { normal(t, i).forEach((q, k) => v.setFloat32(o + k * 4, q, true)); for (let k = 0; k < 9; k++) v.setFloat32(o + 12 + k * 4, t[i + k], true); o += 50 } return new Uint8Array(b)
}
export interface Parca3 { ad: string; renk: string; tri: Tri }
export function glbYaz(P: Parca3[]): Uint8Array {
  P = P.filter(p => p.tri.length); const lin = (c: number) => { c /= 255; return +(c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4).toFixed(4) }, renk = [...new Set(P.map(p => p.renk))], bv: any[] = [], ac: any[] = [], top = P.reduce((s, p) => s + p.tri.length * 8, 0), bin = new Float32Array(top / 4); let o = 0
  const mesh = P.map(p => { const m = p.tri.length, poz = new Float32Array(m), nor = new Float32Array(m); for (let i = 0; i < m; i += 9) { const N = normal(p.tri, i); for (let k = 0; k < 9; k += 3) { poz[i + k] = p.tri[i + k] / 1000; poz[i + k + 1] = p.tri[i + k + 2] / 1000; poz[i + k + 2] = -p.tri[i + k + 1] / 1000; nor[i + k] = N[0]; nor[i + k + 1] = N[2]; nor[i + k + 2] = -N[1] } }
    const s = sinir(poz), ek = (d: Float32Array, x: any) => { bin.set(d, o); bv.push({ buffer: 0, byteOffset: o * 4, byteLength: d.byteLength, target: 34962 }); o += d.length; ac.push({ bufferView: bv.length - 1, componentType: 5126, count: d.length / 3, type: 'VEC3', ...x }); return ac.length - 1 }
    return { name: p.ad, primitives: [{ attributes: { POSITION: ek(poz, { min: s.a, max: s.b }), NORMAL: ek(nor, {}) }, material: renk.indexOf(p.renk) }] } })
  const J = { asset: { version: '2.0', generator: 'DevreLab' }, scene: 0, scenes: [{ nodes: P.map((_, i) => i) }], nodes: P.map((p, i) => ({ name: p.ad, mesh: i })), meshes: mesh, materials: renk.map(r => ({ pbrMetallicRoughness: { baseColorFactor: [1, 3, 5].map(k => lin(parseInt(r.slice(k, k + 2), 16))).concat(1), metallicFactor: 0.1, roughnessFactor: 0.6 } })), accessors: ac, bufferViews: bv, buffers: [{ byteLength: bin.byteLength }] }
  let js = new TextEncoder().encode(JSON.stringify(J)); const p4 = new Uint8Array(Math.ceil(js.length / 4) * 4).fill(32); p4.set(js); js = p4; const O = new Uint8Array(28 + js.length + bin.byteLength), v = new DataView(O.buffer); v.setUint32(0, 0x46546c67, true); v.setUint32(4, 2, true); v.setUint32(8, O.length, true); v.setUint32(12, js.length, true); v.setUint32(16, 0x4e4f534a, true); O.set(js, 20); v.setUint32(20 + js.length, bin.byteLength, true); v.setUint32(24 + js.length, 0x004e4942, true); O.set(new Uint8Array(bin.buffer), 28 + js.length); return O
}
// ---- basit biçimler
export function kutu3(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Tri { const p: V3[] = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]; return Float32Array.from([0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7].flatMap(i => p[i])) }
type N2 = [number, number]
const alan = (p: N2[]) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1] }, 0) / 2
/** Delikli çokgeni üçgenlere böler: delikler dış çizgiye köprülenir, kulaklar kesilir */
export function ucgenle(dis: N2[], delik: N2[][] = []): N2[] {
  let P = alan(dis) < 0 ? [...dis].reverse() : [...dis]
  for (const d0 of [...delik].sort((a, b) => Math.max(...b.map(q => q[0])) - Math.max(...a.map(q => q[0])))) { const d = alan(d0) > 0 ? [...d0].reverse() : [...d0]; let h = 0; d.forEach((q, i) => { if (q[0] > d[h][0]) h = i }); const M = d[h]; let en = -1, eu = 1e18; const kes = (a: N2, b: N2, c: N2, e: N2) => { const y = (p: N2, q: N2, r: N2) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return y(a, b, c) * y(a, b, e) < -1e-12 && y(c, e, a) * y(c, e, b) < -1e-12 }
    P.forEach((q, i) => { const u = (q[0] - M[0]) ** 2 + (q[1] - M[1]) ** 2; if (u < eu && !P.some((a, k) => kes(M, q, a, P[(k + 1) % P.length])) && !d.some((a, k) => kes(M, q, a, d[(k + 1) % d.length]))) { eu = u; en = i } }); if (en < 0) continue; P = [...P.slice(0, en + 1), ...d.slice(h), ...d.slice(0, h + 1), ...P.slice(en)] }
  const o: N2[] = [], ix = P.map((_, i) => i), cr = (a: N2, b: N2, c: N2) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
  for (let g = 0; ix.length > 3 && g < 20000; g++) { let k = -1; for (let i = 0; i < ix.length; i++) { const a = P[ix[(i + ix.length - 1) % ix.length]], b = P[ix[i]], c = P[ix[(i + 1) % ix.length]]; if (cr(a, b, c) <= 1e-12) continue; if (ix.some(j => { const q = P[j]; return q !== a && q !== b && q !== c && !(q[0] === a[0] && q[1] === a[1]) && !(q[0] === b[0] && q[1] === b[1]) && !(q[0] === c[0] && q[1] === c[1]) && cr(a, b, q) >= 0 && cr(b, c, q) >= 0 && cr(c, a, q) >= 0 })) continue; k = i; break }
    if (k < 0) { k = ix.findIndex((_, i) => Math.abs(cr(P[ix[(i + ix.length - 1) % ix.length]], P[ix[i]], P[ix[(i + 1) % ix.length]])) <= 1e-9); if (k < 0) k = 0; ix.splice(k, 1); continue } o.push(P[ix[(k + ix.length - 1) % ix.length]], P[ix[k]], P[ix[(k + 1) % ix.length]]); ix.splice(k, 1) }
  if (ix.length === 3) o.push(...ix.map(i => P[i])); return o
}
/** Çokgenin z0–z1 arası kalın hâli */
export function levha(dis: N2[], delik: N2[][], z0: number, z1: number): Tri { const o: number[] = [], U = ucgenle(dis, delik); for (let i = 0; i < U.length; i += 3) { const [a, b, c] = [U[i], U[i + 1], U[i + 2]]; o.push(...a, z1, ...b, z1, ...c, z1, ...a, z0, ...c, z0, ...b, z0) } for (const [p, y] of [[dis, 1], ...delik.map(d => [d, -1])] as [N2[], number][]) { const q = alan(p) * y > 0 ? p : [...p].reverse(); q.forEach((a, i) => { const b = q[(i + 1) % q.length]; o.push(...a, z0, ...b, z0, ...b, z1, ...a, z0, ...b, z1, ...a, z1) }) } return Float32Array.from(o) }
export const cember = (x: number, y: number, r: number, n = 24): N2[] => Array.from({ length: n }, (_, i) => [x + r * Math.cos(i / n * 2 * Math.PI), y + r * Math.sin(i / n * 2 * Math.PI)])
/** Kapalı ağın hacmi; delik ya da ters yüz varsa beklenenden sapar */
export const hacim = (t: Tri) => { let s = 0; for (let i = 0; i < t.length; i += 9) s += t[i] * (t[i + 4] * t[i + 8] - t[i + 5] * t[i + 7]) - t[i + 1] * (t[i + 3] * t[i + 8] - t[i + 5] * t[i + 6]) + t[i + 2] * (t[i + 3] * t[i + 7] - t[i + 4] * t[i + 6]); return s / 6 }
