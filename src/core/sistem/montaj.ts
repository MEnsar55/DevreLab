/** Devrenin gövdeye takılış sırası ve parçalara gövdede boş yer bulma */
import type { Circuit } from '../types'
import type { V3 } from './ag3'
import { kutuAg, type Agac, type Cisim } from './carpisma'
import type { K3 } from './dizi'
import type { Kablo } from './kablo'
import { donme, type Sistem } from './sistem'
export interface MontajAdimi { tur: 'govde' | 'parca' | 'kablo' | 'kapak'; /** Bu adımda yerine giren gövde ya da parçalar */ adlar: string[]; baslik: string; not: string[] }
const vida = (r: number) => r >= 2 ? 'M4' : r >= 1.45 ? 'M3' : r >= 1.2 ? 'M2.5' : 'M2'
/** Önce taban, sonra içindekiler, kapağın altına asılanlar, kablolar ve en son kapak */
export function montajAdimlari(S: Sistem, cc: Circuit, C: { ad: string; c: Cisim }[], kablolar: Pick<Kablo, 'ad' | 'hedef' | 'boy' | 'teller'>[]): MontajAdimi[] {
  const o: MontajAdimi[] = [], kapak = new Set(S.govdeler.filter(g => g.kapak).map(g => g.ad)), G = S.govdeler.filter(g => !g.kapak && !g.gizli), bagli = new Set(S.eklemler.map(e => e.bagli)), cis = new Map(C.map(q => [q.ad, q.c])), kart = (id: string) => id === 'pcb' || !!cc.defs.get(id)?.board
  const kok = G.filter(g => !bagli.has(g.ad)); if (kok.length) o.push({ tur: 'govde', adlar: kok.map(g => g.ad), baslik: `Gövdeyi hazırla: ${kok.map(g => g.ad).join(', ')}`, not: ['Destekleri temizle, vida deliklerini bir kez vidayla aç.'] })
  for (const e of S.eklemler) if (G.some(g => g.ad === e.bagli)) o.push({ tur: 'govde', adlar: [e.bagli], baslik: `${e.bagli} gövdesini ${e.govde} gövdesine tak`, not: [e.servo ? `Mili ${e.servo} servosuna bağla.` : 'Milin rahat döndüğünü elle dene.'] })
  const parca = (id: string, ustte: boolean): MontajAdimi => { const c = cis.get(id), d = c?.delikler ?? []; return { tur: 'parca', adlar: [id], baslik: ustte ? `${id} parçasını kapağın altına tak` : `${id === 'pcb' ? 'PCB' : id} yerine otursun`, not: [d.length ? `${d.length} adet ${vida(d[0].r)} vidayla sabitle.` : 'Vida deliği yok: yuvasına oturt, gerekirse bantla ya da yapıştırıcıyla sabitle.', ...(c?.kutular.some(k => k.sicak) ? ['Isınan parça var: çevresinde hava boşluğu bırak.'] : [])] } }
  const alan = (id: string) => { const k = cis.get(id)?.kutular[0]; return k ? k.h[0] * k.h[1] : 0 }, Y = S.yerler.filter(y => cis.has(y.ad)).sort((a, b) => +kart(b.ad) - +kart(a.ad) || alan(b.ad) - alan(a.ad))
  for (const y of Y) if (!kapak.has(y.govde)) o.push(parca(y.ad, false)); for (const y of Y) if (kapak.has(y.govde)) o.push(parca(y.ad, true))
  if (kablolar.length) o.push({ tur: 'kablo', adlar: kablolar.map(k => k.ad), baslik: 'Kabloları bağla', not: kablolar.map(k => `${k.ad} → ${k.hedef}: ${k.teller.length} tel, ${k.boy} mm`) })
  if (kapak.size) o.push({ tur: 'kapak', adlar: [...kapak], baslik: 'Kapağı kapat', not: ['Kapatmadan önce devreyi bir kez çalıştırıp dene; kablo sıkışmasın.'] }); return o
}
/** Kablonun ucundaki konnektör ve dışarıdaki güç kaynağı kutunun içine konmaz */
export const icineGirer = (tip: string) => tip !== 'breadboard' && !/^(konnektor|usb-guc|adaptor|guc-kaynagi|yuk$)/.test(tip)
export interface Bulunan { ad: string; p: V3; don: 0 | 90 | 180 | 270 }
const DON = [0, 90, 180, 270] as const, cev = (x: number, y: number, d: number): [number, number] => d === 0 ? [x, y] : d === 90 ? [-y, x] : d === 180 ? [-x, -y] : [y, -x]
/** Parçaları gövdenin tabanına, birbirine ve duvarlara değmeyecek biçimde dizer. Fişi olan kart, girişi duvara bakacak yere konur */
export function yerBul(ag: Agac, P: Cisim[], dolu: K3[]): { yer: Bulunan[]; sigmayan: string[] } {
  const s = ag.s, D = [...dolu], yer: Bulunan[] = [], sigmayan: string[] = [], adim = Math.max(1.5, Math.max(s.b[0] - s.a[0], s.b[1] - s.a[1]) / 45), taban = new Map<string, [number, number] | null>()
  /** Bu noktada en alttaki boşluğun tabanı ve tavanı */
  const zemin = (x: number, y: number) => { const k = `${Math.round(x * 2)},${Math.round(y * 2)}`; let v = taban.get(k); if (v === undefined) { const H = ag.isin([Math.round(x * 2) / 2 + 0.0131, Math.round(y * 2) / 2 + 0.0173, s.b[2] + 1], [0, 0, -1]); v = H.length < 2 ? null : [s.b[2] + 1 - H[H.length - 2], H.length > 2 ? s.b[2] + 1 - H[H.length - 3] : Infinity]; taban.set(k, v) } return v }
  const olcu = (c: Cisim): K3 => { const K = c.kutular.filter(k => k.tur !== 'bacak' && !k.mil); return { a: [0, 1, 2].map(i => Math.min(...K.map(k => k.m[i] - k.h[i]))) as V3, b: [0, 1, 2].map(i => Math.max(...K.map(k => k.m[i] + k.h[i]))) as V3 } }
  const L = P.map(c => ({ c, B: olcu(c) })).sort((x, y) => (y.B.b[0] - y.B.a[0]) * (y.B.b[1] - y.B.a[1]) - (x.B.b[0] - x.B.a[0]) * (x.B.b[1] - x.B.a[1]))
  for (const { c, B } of L) {
    const kart = c.kutular.find(k => k.tur === 'kart'), kal = c.delikler.length || kart ? 5 : 0.2, asagi = Math.max(0, -Math.min(0, ...c.kutular.map(k => k.m[2] - k.h[2]))), yuk = B.b[2], K = kart ?? c.kutular[0]; let b: (Bulunan & { puan: number; k: K3 }) | null = null
    const cikis = c.soketler.flatMap(q => { const t = ([[q.m[0] + q.h[0] - K.m[0] - K.h[0], 1, 0], [K.m[0] - K.h[0] - q.m[0] + q.h[0], -1, 0], [q.m[1] + q.h[1] - K.m[1] - K.h[1], 0, 1], [K.m[1] - K.h[1] - q.m[1] + q.h[1], 0, -1]] as V3[]).sort((x, y) => y[0] - x[0])[0]; return t[0] < 0.5 ? [] : [{ p: [q.m[0], q.m[1], q.m[2]] as V3, d: [t[1], t[2]] as [number, number], yol: t[1] ? K.h[0] : K.h[1] }] })
    for (const don of DON) { const u = cev(B.a[0], B.a[1], don), v = cev(B.b[0], B.b[1], don), x0 = Math.min(u[0], v[0]) - 0.5, x1 = Math.max(u[0], v[0]) + 0.5, y0 = Math.min(u[1], v[1]) - 0.5, y1 = Math.max(u[1], v[1]) + 0.5
      for (let x = s.a[0] - x0; x + x1 <= s.b[0]; x += adim) for (let y = s.a[1] - y0; y + y1 <= s.b[1]; y += adim) {
        let z = -Infinity, tav = Infinity, zn = Infinity, kotu = false; for (let i = 0; i < 9 && !kotu; i++) { const q = zemin(x + x0 + (x1 - x0) * (i % 3) / 2, y + y0 + (y1 - y0) * Math.floor(i / 3) / 2); if (!q) kotu = true; else { z = Math.max(z, q[0]); zn = Math.min(zn, q[0]); tav = Math.min(tav, q[1]) } } if (kotu || z - zn > 0.6) continue
        const zz = z + Math.max(kal, asagi + 0.5), k: K3 = { a: [x + x0, y + y0, z], b: [x + x1, y + y1, zz + yuk] }; if (k.b[2] > tav - 0.5 || D.some(q => k.a[0] < q.b[0] + 1.5 && k.b[0] > q.a[0] - 1.5 && k.a[1] < q.b[1] + 1.5 && k.b[1] > q.a[1] - 1.5 && k.a[2] < q.b[2] && k.b[2] > q.a[2])) continue
        let puan = (Math.min(k.a[0] - s.a[0], s.b[0] - k.b[0]) + Math.min(k.a[1] - s.a[1], s.b[1] - k.b[1])) * 0.3 + Math.max(0, k.b[2] - s.b[2]) * 20 + don * 0.001; if (b && !cikis.length && puan >= b.puan) continue
        for (const q of cikis) { const [px, py] = cev(q.p[0], q.p[1], don), [dx, dy] = cev(q.d[0], q.d[1], don), h = ag.isin([x + px, y + py, zz + q.p[2]], [dx, dy, 0]); if (h.length) puan += Math.min(80, Math.max(0, h[0] - q.yol)) * 3; if (D.some(w => { const a = [x + px, y + py], e = [a[0] + dx * 200, a[1] + dy * 200]; return Math.min(a[0], e[0]) < w.b[0] && Math.max(a[0], e[0]) > w.a[0] && Math.min(a[1], e[1]) < w.b[1] && Math.max(a[1], e[1]) > w.a[1] })) puan += 200 } if (b && puan >= b.puan) continue
        const P = { r: donme([0, 0, don]), t: [x, y, zz] as V3 }; if (c.kutular.some(q => kutuAg(q, P, ag, 0.3) > 0.01)) continue // arada direk ya da bölme var
        b = { ad: c.ad, p: [+x.toFixed(1), +y.toFixed(1), +zz.toFixed(2)], don, puan, k } } }
    if (b) { D.push(b.k); yer.push({ ad: b.ad, p: b.p, don: b.don }) } else sigmayan.push(c.ad)
  } return { yer, sigmayan }
}
