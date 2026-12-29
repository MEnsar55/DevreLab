/** Kart üstü kamera: arayüz gerçek görüntü (fotoğraf, bilgisayar kamerası) vermezse çizilen deneme görüntüsü ve küçük bir JPEG kodlayıcı */
export type Kare = Uint8ClampedArray
/** Deneme görüntüsü: gökyüzü, tepe, renkli kutular ve gidip gelen kırmızı top. Renk ve hareket algılama kodları denenebilsin diye */
export function sahne(w: number, h: number, t: number): Kare {
  const o = new Uint8ClampedArray(w * h * 4), s = t * 1e-6, bx = 0.5 + 0.36 * Math.sin(s * 1.6), by = 0.62 - 0.22 * Math.abs(Math.cos(s * 3.2)), en = w / h
  for (let y = 0, k = 0; y < h; y++) { const v = y / h; for (let x = 0; x < w; x++, k += 4) { const u = x / w; let r: number, g: number, b: number
    if (v > 0.72) { r = 92; g = 104; b = 84 + 40 * (v - 0.72) } else if (v > 0.55 + 0.09 * Math.sin(u * 7) + 0.03 * Math.sin(u * 19)) { r = 66; g = 128; b = 74 } else { r = 120 + 90 * v; g = 178 + 50 * v; b = 236 }
    if ((u - 0.84) ** 2 * en * en + (v - 0.16) ** 2 < 0.0064) { r = 255; g = 222; b = 90 }
    if (v > 0.6 && v < 0.84) { if (u > 0.08 && u < 0.08 + 0.24 / en) { r = 32; g = 84; b = 214 } else if (u > 0.92 - 0.24 / en && u < 0.92) { r = 38; g = 176; b = 72 } }
    const d = (u - bx) ** 2 * en * en + (v - by) ** 2; if (d < 0.0144) { const q = 1 - d / 0.03; r = 226 * q + 20; g = 34 * q; b = 30 * q }
    o[k] = r; o[k + 1] = g; o[k + 2] = b; o[k + 3] = 255 } }
  return o
}
export interface KamAyar { ters: boolean; ayna: boolean; parlak: number; kontrast: number; etki: number; cubuk: boolean }
export const kamAyar = (): KamAyar => ({ ters: false, ayna: false, parlak: 0, kontrast: 0, etki: 0, cubuk: false })
const CUBUK = [[255, 255, 255], [255, 255, 0], [0, 255, 255], [0, 255, 0], [255, 0, 255], [255, 0, 0], [0, 0, 255], [0, 0, 0]]
/** Algılayıcı ayarlarını uygular: çevirme, parlaklık, siyah-beyaz… */
export function isle(q: Kare, w: number, h: number, a: KamAyar): Kare {
  if (!a.ters && !a.ayna && !a.parlak && !a.kontrast && !a.etki && !a.cubuk) return q; const o = new Uint8ClampedArray(q.length), m = 1 + a.kontrast * 0.2, e = a.parlak * 24
  for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k += 4) { const i = ((a.ters ? h - 1 - y : y) * w + (a.ayna ? w - 1 - x : x)) * 4; let [r, g, b] = a.cubuk ? CUBUK[Math.floor(x * 8 / w)] : [q[i], q[i + 1], q[i + 2]]; if (a.etki === 1) { r = 255 - r; g = 255 - g; b = 255 - b } else if (a.etki === 2) r = g = b = 0.299 * r + 0.587 * g + 0.114 * b; o[k] = (r - 128) * m + 128 + e; o[k + 1] = (g - 128) * m + 128 + e; o[k + 2] = (b - 128) * m + 128 + e; o[k + 3] = 255 }
  return o
}
export const gri = (q: Kare) => { const o = new Uint8Array(q.length / 4); for (let i = 0, k = 0; i < o.length; i++, k += 4) o[i] = 0.299 * q[k] + 0.587 * q[k + 1] + 0.114 * q[k + 2]; return o }
/** OV2640 gibi yüksek bayt önde */
export const rgb565 = (q: Kare) => { const o = new Uint8Array(q.length / 2); for (let i = 0, k = 0; i < o.length; i += 2, k += 4) { const v = (q[k] & 0xf8) << 8 | (q[k + 1] & 0xfc) << 3 | q[k + 2] >> 3; o[i] = v >> 8; o[i + 1] = v & 255 } return o }
// ---------------------------------------------------------------- temel (baseline) JPEG, 4:2:0
const ZZ = [0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28, 35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63]
const QY = [16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99]
const QC = [17, 18, 24, 47, 99, 99, 99, 99, 18, 21, 26, 66, 99, 99, 99, 99, 24, 26, 56, 99, 99, 99, 99, 99, 47, 66, 99, 99, 99, 99, 99, 99, ...Array(32).fill(99)]
const hex = (s: string) => s.match(/../g)!.map(x => parseInt(x, 16)), DV = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
const DCY = [0, 1, 5, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0], DCC = [0, 3, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0], ACY = [0, 2, 1, 3, 3, 2, 4, 3, 5, 5, 4, 4, 0, 0, 1, 125], ACC = [0, 2, 1, 2, 4, 4, 3, 4, 7, 5, 4, 4, 0, 1, 2, 119]
const AVY = hex('01020300041105122131410613516107227114328191a1082342b1c11552d1f02433627282090a161718191a25262728292a3435363738393a434445464748494a535455565758595a636465666768696a737475767778797a838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae1e2e3e4e5e6e7e8e9eaf1f2f3f4f5f6f7f8f9fa')
const AVC = hex('0001020311040521310612415107617113223281081442 91a1b1c109233352f0156272d10a162434e125f11718191a262728292a35363738393a434445464748494a535455565758595a636465666768696a737475767778797a82838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae2e3e4e5e6e7e8e9eaf2f3f4f5f6f7f8f9fa'.replace(/ /g, ''))
const huf = (n: number[], v: number[]) => { const T: [number, number][] = []; let c = 0, k = 0; for (let i = 0; i < 16; i++) { for (let j = 0; j < n[i]; j++) T[v[k++]] = [c++, i + 1]; c <<= 1 } return T }
const HDY = huf(DCY, DV), HDC = huf(DCC, DV), HAY = huf(ACY, AVY), HAC = huf(ACC, AVC)
const KOS = Array.from({ length: 64 }, (_, i) => { const u = i >> 3, x = i & 7; return (u ? 0.5 : Math.SQRT1_2 / 2) * Math.cos((2 * x + 1) * u * Math.PI / 16) })
/** kalite: 0-63, küçüldükçe görüntü iyileşir (ESP32 kamera kütüphanesindeki gibi) */
export function jpeg(q: Kare, w: number, h: number, kalite = 12): Uint8Array {
  const olc = Math.max(2, Math.min(255, kalite * 4)), kq = (T: number[]) => T.map(v => Math.max(1, Math.min(255, Math.round(v * olc / 100)))), ty = kq(QY), tc = kq(QC); let o = new Uint8Array(4096 + (w * h >> 1)), n = 0
  const b = (...v: number[]) => { if (n + v.length + 8 > o.length) { const y = new Uint8Array(o.length * 2); y.set(o); o = y } for (const x of v) o[n++] = x }
  b(0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70, 73, 70, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xff, 0xdb, 0, 132, 0, ...ZZ.map(i => ty[i]), 1, ...ZZ.map(i => tc[i]), 0xff, 0xc0, 0, 17, 8, h >> 8, h & 255, w >> 8, w & 255, 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1)
  b(0xff, 0xc4, 1, 0xa2, 0, ...DCY, ...DV, 0x10, ...ACY, ...AVY, 1, ...DCC, ...DV, 0x11, ...ACC, ...AVC, 0xff, 0xda, 0, 12, 3, 1, 0, 2, 0x11, 3, 0x11, 0, 63, 0)
  let bit = 0, say = 0; const yaz = (v: number, u: number) => { bit = bit << u | v; say += u; while (say >= 8) { const x = bit >> say - 8 & 255; b(x); if (x === 255) b(0); say -= 8 } bit &= (1 << say) - 1 }
  const blok = new Float64Array(64), ara = new Float64Array(64), son = [0, 0, 0]
  const kod = (c: number, T: number[], D: [number, number][], A: [number, number][]) => {
    for (let y = 0; y < 8; y++) for (let u = 0; u < 8; u++) { let s = 0; for (let x = 0; x < 8; x++) s += blok[y * 8 + x] * KOS[u * 8 + x]; ara[y * 8 + u] = s }
    let sif = 0; for (let z = 0; z < 64; z++) { const i = ZZ[z], v = i >> 3, u = i & 7; let s = 0; for (let y = 0; y < 8; y++) s += ara[y * 8 + u] * KOS[v * 8 + y]; let k = Math.round(s / T[i]); if (!z) { const d = k - son[c]; son[c] = k; k = d } else { if (!k) { sif++; continue } while (sif > 15) { yaz(...A[0xf0]); sif -= 16 } } const m = Math.abs(k), l = m ? 32 - Math.clz32(m) : 0; yaz(...(z ? A[sif << 4 | l] : D[l])); if (l) yaz(k < 0 ? k + (1 << l) - 1 : k, l); sif = 0 } if (sif) yaz(...A[0]) }
  for (let Y = 0; Y < h; Y += 16) for (let X = 0; X < w; X += 16) {
    for (let j = 0; j < 4; j++) { const x0 = X + (j & 1) * 8, y0 = Y + (j >> 1) * 8; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const i = (Math.min(h - 1, y0 + y) * w + Math.min(w - 1, x0 + x)) * 4; blok[y * 8 + x] = 0.299 * q[i] + 0.587 * q[i + 1] + 0.114 * q[i + 2] - 128 } kod(0, ty, HDY, HAY) }
    for (let c = 1; c < 3; c++) { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { let s = 0; for (let k = 0; k < 4; k++) { const i = (Math.min(h - 1, Y + y * 2 + (k >> 1)) * w + Math.min(w - 1, X + x * 2 + (k & 1))) * 4; s += c === 1 ? -0.168736 * q[i] - 0.331264 * q[i + 1] + 0.5 * q[i + 2] : 0.5 * q[i] - 0.418688 * q[i + 1] - 0.081312 * q[i + 2] } blok[y * 8 + x] = s / 4 } kod(c, tc, HDC, HAC) } }
  if (say) yaz((1 << 8 - say) - 1, 8 - say); b(0xff, 0xd9); return o.slice(0, n)
}
/** Web yanıtı metin değil ham bayt mı */
export const ikili = (tur: string) => /^\s*(image\/(?!svg)|audio\/|video\/|application\/(octet-stream|pdf|zip))/i.test(tur)
