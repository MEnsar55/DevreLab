/** Gerçek karta yükleme ve seri bağlantının durumu; panel kapansa da iş sürer */
import { create } from 'zustand'
import { getS, toast } from './store'
import { masaustu, type KartDurum, type Port } from './masaustu'
import { derleHatalari, gercekKod, hedefBul, kutuphaneler, seriHiz, yuklemeHatasi } from '../core/yukle'
import { isPython } from '../core/mcu/derle'
import type { Comp, Diag, PartDef } from '../core/types'
interface K { durum: KartDurum | null; portlar: Port[]; port: string; hedef: Record<string, number>; is: '' | 'kur' | 'yukle' | 'derle' | 'kaldir'; asama: string; yuzde: number | null; log: string[]; sonuc: { ok: boolean; msg: string; coz?: string } | null; hatalar: Diag[]; seriNo: number; hiz: number; metin: string }
export const useK = create<K>(() => ({ durum: null, portlar: [], port: '', hedef: {}, is: '', asama: '', yuzde: null, log: [], sonuc: null, hatalar: [], seriNo: 0, hiz: 0, metin: '' }))
const get = useK.getState, set = useK.setState, M = masaustu?.kart
const err = (r: unknown): string | null => r && typeof r === 'object' && 'err' in r ? String((r as { err: string }).err) : null
export async function durumYenile() { if (!M) return; const d = await M.durum(); if (!('err' in d)) set({ durum: d }) }
export async function portYenile() { if (!M) return; const p = await M.portlar(); if ('err' in p) return; const v = get().port, y = p.some(q => q.ad === v) ? v : p.find(q => q.usb)?.ad ?? ''; if (JSON.stringify(p) !== JSON.stringify(get().portlar) || y !== v) set({ portlar: p, port: y }) }
/** Devredeki kart, kodu ve gerçek karşılığı */
export function secili(): { c: Comp; d: PartDef; kod: string; H: ReturnType<typeof hedefBul>; py: boolean } | null {
  const { cc, doc, kodKart } = getS(), B = cc.comps.filter(c => cc.defs.get(c.id)!.board), c = B.find(b => b.id === kodKart) ?? B[0]; if (!c) return null
  const d = cc.defs.get(c.id)!, kod = doc.kod[c.id] ?? (c === B[0] ? doc.kod[''] : '') ?? ''; return { c, d, kod, H: hedefBul(d), py: !!kod.trim() && isPython(kod) }
}
let dinliyor = false
async function dinle() {
  if (dinliyor || !M) return; dinliyor = true; let bek: string[] = [], t = 0; const bos = () => { t = 0; const b = bek; bek = []; set({ log: [...get().log, ...b].slice(-1500) }) }
  await M.olay(o => { if (o.tip === 'asama') set({ asama: o.metin, yuzde: null }); else if (o.tip === 'yuzde') set({ yuzde: o.metin === '' ? null : +o.metin }); else { bek.push(o.metin); t ||= window.setTimeout(bos, 80); const y = get().is === 'yukle' && o.metin.match(/(?:Writing|Yaz).*?(\d+(?:\.\d+)?)\s*%/i); if (y) set({ yuzde: Math.round(+y[1]) }) } })
  const coz = new TextDecoder(); await M.seri(o => { if (o.no !== get().seriNo) return; if (o.b.length) set({ metin: (get().metin + coz.decode(new Uint8Array(o.b), { stream: true })).slice(-200000) }); if (o.bitti) set({ seriNo: 0 }) })
}
async function calis<T>(is: K['is'], f: () => Promise<T | { err: string }>): Promise<T | { err: string }> { await dinle(); set({ is, log: [], sonuc: null, hatalar: [], yuzde: null, asama: '' }); try { return await f() } finally { set({ is: '', yuzde: null, asama: '' }) } }
const iptal = (e: string) => e.includes('İPTAL')
export async function derleyiciKur(id: string) { const e = err(await calis('kur', () => M!.kur(id))); await durumYenile(); set({ sonuc: !e ? { ok: true, msg: 'Derleyici kuruldu. Artık karta yükleyebilirsin.' } : iptal(e) ? { ok: false, msg: 'Kurulum durduruldu.' } : { ok: false, msg: 'Derleyici kurulamadı.', coz: e } }) }
export async function derleyiciKaldir(id: string) { const e = err(await calis('kaldir', () => M!.kaldir(id))); await durumYenile(); set({ sonuc: e ? { ok: false, msg: 'Kaldırılamadı.', coz: e } : { ok: true, msg: 'Derleyici kaldırıldı.' } }) }
export async function klasorSec() { const r = await M!.klasor(), e = err(r); if (e) toast(e, true); await durumYenile() }
export const isDurdur = () => M?.dur()
export async function yukle(yalnizDerle = false) {
  const s = secili(); if (!s?.H || !M) return; const h = s.H.hedefler[get().hedef[s.d.id] ?? 0] ?? s.H.hedefler[0], port = yalnizDerle || s.H.stlink ? null : get().port || null, seriAcik = get().seriNo > 0
  const r = await calis(yalnizDerle ? 'derle' : 'yukle', () => M!.yukle({ cip: s.H!.cip, fqbn: h.fqbn, kod: gercekKod(s.kod, s.d), kutuphaneler: kutuphaneler(s.kod, s.H!.cip), port, portsuz: !yalnizDerle && !!s.H!.stlink })), e = err(r)
  if (e === null) { const c = r as string, m = c.match(/(\d+) bytes? \((\d+)%\)/); set({ sonuc: { ok: true, msg: (yalnizDerle ? 'Kod bu kart için hatasız derlendi.' : 'Kod karta yüklendi, kart çalışıyor.') + (m ? ` Program belleğinin %${m[2]}\'i dolu.` : '') } }); if (port && (seriAcik || /\bSerial\b/.test(s.kod))) { await new Promise(r => setTimeout(r, 1200)); await portYenile(); if (get().portlar.some(p => p.ad === port)) await seriAc(seriHiz(s.kod)) } return }
  if (iptal(e)) return set({ sonuc: { ok: false, msg: 'İşlem durduruldu.' } })
  if (e.startsWith('YUKLEME')) { const [msg, coz] = yuklemeHatasi(e); return set({ sonuc: { ok: false, msg, coz } }) }
  const H = derleHatalari(e); set({ hatalar: H, sonuc: H.length ? { ok: false, msg: `Kod gerçek kart için derlenemedi: ${H.length} hata.` } : { ok: false, msg: 'İşlem tamamlanamadı.', coz: e.split('\n').filter(Boolean).slice(-3).join('\n') } })
}
export async function seriAc(hiz?: number) { if (!M) return; await dinle(); const h = hiz || get().hiz || 9600; set({ metin: '', hiz: h }); const r = await M.ac(get().port, h); if (typeof r !== 'number') { set({ seriNo: 0 }); return toast(r.err, true) } set({ seriNo: r }) }
export async function seriKapat() { set({ seriNo: 0 }); await M?.kapat() }
export async function seriGonder(t: string) { const r = await M?.yaz(t + '\n'), e = err(r); if (e) toast(e, true) }
