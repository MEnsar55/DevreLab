/** Dönen ve yer değiştiren parçaların ekrandaki hâli. Gerçek hız ekrana sığmaz: saniyede 100 tur atan motor, karelere denk geldikçe
 *  titrer ya da geri dönüyormuş gibi görünür. Bu katman hızlı dönüşü okunur bir hıza sıkıştırıp bulanıklaştırır, güç kesilince de
 *  kanatları savrularak yavaşlatır. Benzetimin ölçtüğü devir ve açı değişmez. */
export interface Don { a: number; w: number; o?: number; g?: number }
/** Kendi ağırlığıyla dönmeyi sürdürenler */
export const SERBEST = new Set(['dc-motor', 'pompa', 'fan', 'esc-bldc'])
/** Açısı önemli olanlar: yavaşken gerçek açıyı birebir gösterir */
export const TAM = new Set(['nema17', 'step-motor', 'can-motor'])
const KONUM = new Set(['role', 'vana']), YAVAS = 10, TUR = 2 * Math.PI
export const hareketli = (id: string) => SERBEST.has(id) || TAM.has(id) || KONUM.has(id) || id === 'servo'
/** Gerçek hız (rad/sn) → ekranda gösterilen hız. Yavaşta aynıdır, hızlandıkça daha az artar */
export const ekranHizi = (w: number) => { const m = Math.abs(w); return m <= YAVAS ? w : Math.sign(w) * (YAVAS + 4 * Math.log(m / YAVAS)) }
export const bulaniklik = (w: number) => { const x = Math.max(0, Math.min(1, (Math.abs(w) - 14) / 70)); return x * x * (3 - 2 * x) }
const cevir = (d: Don, dt: number) => { d.a = (d.a + Math.max(-0.4, Math.min(0.4, ekranHizi(d.w) * dt))) % TUR }
/** dt: ekranda geçen süre (sn), hiz: benzetimin gerçek zamana oranı. Sonuç v.don (açı), v.bul (bulanıklık) ve v.gec (0-1 geçiş) olur */
export function dondur(d: Don, v: any, tur: string, dt: number, hiz = 1) {
  if (dt <= 0) dt = 1e-3
  if (SERBEST.has(tur)) {
    const h = (v.rpm ?? 0) * Math.PI / 30 * hiz
    if (d.w * h >= 0 && Math.abs(h) >= Math.abs(d.w)) d.w += (h - d.w) * (1 - Math.exp(-dt / 0.08))
    else { const f = d.w - h, m = (Math.abs(f) / 0.55 + 3) * (d.w * h < 0 ? 4 : 1) * dt; d.w = m >= Math.abs(f) ? h : d.w - Math.sign(f) * m }
    cevir(d, dt); v.don = d.a; v.bul = bulaniklik(d.w)
  } else if (TAM.has(tur)) {
    const a = (v.ang ?? 0) * (tur === 'can-motor' ? Math.PI / 180 : 1), w = d.o === undefined ? 0 : (a - d.o) / dt; d.o = a; d.w = w
    if (Math.abs(w) < 12) { const f = a - d.a - TUR * Math.round((a - d.a) / TUR); d.a += Math.max(-0.6, Math.min(0.6, f)) } else cevir(d, dt)
    v.don = d.a; v.bul = bulaniklik(w)
  } else if (KONUM.has(tur)) { const h = v.on ? 1 : 0; d.g = d.g === undefined ? h : d.g + (h - d.g) * (1 - Math.exp(-dt / 0.035)); if (Math.abs(h - d.g) < 0.01) d.g = h; v.gec = d.g }
}
/** Benzetim durunca geriye kalan görüntü: ışık ve ses kesilir; dönenler yavaşlar, servo ile kol durduğu yerde kalır */
export function dinlen(d: Don, v: any, tur: string, dt: number): boolean {
  v.rpm = 0; v.on = 0; if (TAM.has(tur)) { v.bul = 0; return false }
  dondur(d, v, tur, dt); return Math.abs(d.w) > 1e-3 || (d.g ?? 0) > 0
}
