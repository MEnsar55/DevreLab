/** Yapay zekâ ile devre üretme: isteği gönderir, gelen dosyayı uygular, devreyi deneyip gerekirse düzelttirir */
import { create } from 'zustand'
import { dil, t as cev } from '../core/ceviri'
import { parseDoc, writeDoc } from '../core/dsl'
import { registry, parsePack } from '../core/registry'
import { rehber } from '../core/rehber'
import { rehberEn } from '../core/rehber.en'
import { runSenaryo } from '../core/senaryo'
import type { Diag } from '../core/types'
import { yanitCoz } from '../core/yanit'
import { govde, hataMetni, modeller, SAGLAYICILAR, satir, yolu, type Mesaj, type SagId } from '../core/yzapi'
import { masaustu, type Hata } from './masaustu'
import { paketMetni } from './paket'
import { degistir, getS, openDoc, paketBekle, toast } from './store'

const K = 'devrelab:yz', kayitli = (() => { try { return JSON.parse(localStorage.getItem(K) ?? '{}') } catch { return {} } })() as { sag?: SagId; model?: Record<string, string>; duzelt?: boolean }
interface Y { acik: boolean; sag: SagId; bagli: Partial<Record<SagId, string>>; hazir: boolean; modeller: string[]; model: Record<string, string>; duzelt: boolean; is: '' | 'baglan' | 'yaz' | 'dene'; tur: number; satirlar: number; bas: number; hata: { msg: string; ayrinti: string } | null; sonuc: { parca: number; sorun: string[]; duzeltme: number; denendi: boolean; /** Geri alınacak adım sayısı */ adim: number } | null }
export const useYz = create<Y>(() => ({ acik: false, sag: SAGLAYICILAR.some(s => s.id === kayitli.sag) ? kayitli.sag! : 'gemini', bagli: {}, hazir: false, modeller: [], model: kayitli.model ?? {}, duzelt: kayitli.duzelt ?? true, is: '', tur: 0, satirlar: 0, bas: 0, hata: null, sonuc: null }))
const get = useYz.getState, set = useYz.setState
const sakla = () => { const { sag, model, duzelt } = get(); localStorage.setItem(K, JSON.stringify({ sag, model, duzelt })) }
export const yzAc = () => { set({ acik: true }); if (!get().hazir) void hazirla() }

// ---- taşıma: masaüstünde Rust köprüsü (anahtar Windows kasasında), tarayıcıda doğrudan istek (anahtar yalnız bu sekmede)
interface Tasima { durum(): Promise<{ id: string; adres: string }[] | Hata>; anahtar(id: SagId, anahtar: string, adres: string): Promise<null | Hata>; iste(id: SagId, govde: string | null, f: (l: string) => void): Promise<{ status: number; body: string } | Hata>; dur(): void }
let iptal: AbortController | null = null
const web: Tasima = {
  async durum() { return SAGLAYICILAR.flatMap(s => { const k = sessionStorage.getItem(`${K}:${s.id}`); return k ? [{ id: s.id, adres: JSON.parse(k).adres }] : [] }) },
  async anahtar(id, anahtar, adres) { adres = adres.trim().replace(/\/+$/, ''); if (!anahtar.trim() && !(id === 'ozel' && adres)) sessionStorage.removeItem(`${K}:${id}`); else { if (id === 'ozel' && !/^https?:\/\/[^\s/]+/.test(adres)) return { err: 'Adres geçersiz. Örnek: http://localhost:11434/v1' }; if (!/^[\x21-\x7e]*$/.test(anahtar.trim())) return { err: 'Anahtar geçersiz karakter içeriyor. Yalnızca anahtarı yapıştır.' }; sessionStorage.setItem(`${K}:${id}`, JSON.stringify({ anahtar: anahtar.trim(), adres })) } return null },
  async iste(id, g, f) {
    const k = JSON.parse(sessionStorage.getItem(`${K}:${id}`) ?? 'null'); if (!k) return { err: 'Önce anahtarını ekle' }; iptal = new AbortController()
    const kok = id === 'ozel' ? k.adres : SAGLAYICILAR.find(s => s.id === id)!.kok, H: Record<string, string> = g ? { 'content-type': 'application/json' } : {}
    if (id === 'claude') Object.assign(H, { 'x-api-key': k.anahtar, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }); else if (k.anahtar) H.authorization = 'Bearer ' + k.anahtar
    try {
      // OpenRouter model listesini herkese verir; anahtar ayrıca denenir
      if (id === 'openrouter' && !g) { const d = await fetch(kok + '/key', { headers: H, credentials: 'omit', signal: iptal.signal }); if (!d.ok) return { status: d.status, body: await d.text() } }
      const r = await fetch(kok + yolu(id, g ? 'sohbet' : 'modeller'), { method: g ? 'POST' : 'GET', headers: H, body: g, credentials: 'omit', referrerPolicy: 'no-referrer', signal: iptal.signal })
      if (!g || !r.ok || !r.body) return { status: r.status, body: await r.text() }
      const o = r.body.pipeThrough(new TextDecoderStream()).getReader(); let b = ''
      for (; ;) { const { done, value } = await o.read(); b += value ?? ''; const L = b.split('\n'); b = done ? '' : L.pop()!; for (const l of L) if (l.trim()) f(l.trim()); if (done) return { status: r.status, body: '' } }
    } catch (e: any) { return { err: e.name === 'AbortError' ? 'DURDU' : 'Sağlayıcıya ulaşılamadı. Bazı sağlayıcılar tarayıcıdan erişime izin vermez; masaüstü uygulamasında bu engel yoktur.' } }
  },
  dur() { iptal?.abort() },
}
const tasi: Tasima = masaustu?.yz ?? web

// ---- bağlantı
async function hazirla() { const d = await tasi.durum(); if (Array.isArray(d)) { set({ bagli: Object.fromEntries(d.map(x => [x.id, x.adres])), hazir: true }); if (get().sag in get().bagli) await modelAl() } else set({ hazir: true }) }
async function modelAl(): Promise<boolean> {
  const { sag } = get(); set({ is: 'baglan', hata: null, modeller: [] })
  const r = await tasi.iste(sag, null, () => { }); if (get().sag !== sag) return false
  let hata: Y['hata'] = null, L: string[] = []
  if ('err' in r) hata = { msg: r.err, ayrinti: '' }; else if (r.status !== 200) hata = hataMetni(r.status, r.body); else { try { L = modeller(r.body) } catch { /* aşağıda bildirilir */ } if (!L.length) hata = { msg: 'Bu adresten model listesi alınamadı.', ayrinti: '' } }
  const eski = get().model[sag], m = L.includes(eski) ? eski : SAGLAYICILAR.find(s => s.id === sag)!.oneri?.(L) ?? (L.length === 1 ? L[0] : '')
  set({ is: '', hata, modeller: L, ...(L.length ? { model: { ...get().model, [sag]: m } } : {}) }); sakla(); return !hata
}
export function sagSec(sag: SagId) { set({ sag, hata: null, sonuc: null, modeller: [] }); sakla(); if (sag in get().bagli) void modelAl() }
export function modelSec(m: string) { set({ model: { ...get().model, [get().sag]: m } }); sakla() }
export function duzeltSec(duzelt: boolean) { set({ duzelt }); sakla() }
export async function baglan(anahtar: string, adres: string) {
  const { sag } = get(); set({ is: 'baglan', hata: null }); const r = await tasi.anahtar(sag, anahtar, adres); if (r && 'err' in r) return set({ is: '', hata: { msg: r.err, ayrinti: '' } })
  // çalışmayan anahtar kayıtlı kalmaz
  if (await modelAl()) set({ bagli: { ...get().bagli, [sag]: adres } }); else await tasi.anahtar(sag, '', '')
}
export async function baglantiSil() { const { sag, bagli } = get(), b = { ...bagli }; delete b[sag]; await tasi.anahtar(sag, '', ''); set({ bagli: b, modeller: [], hata: null, sonuc: null }) }

// ---- rehber
/** Kurulu olmayan paketleri de içeren rehber: yapay zekâ hepsini kullanabilir, gereken paket sonra kendiliğinden kurulur. Kartlar ayrıntılı, öteki parçalar tek satır yazılır ki rehber kısa kalsın */
export async function rehberTam(): Promise<string> {
  const s = getS(), P = [...registry.all(), ...s.customs]
  for (const md of await Promise.all(s.index.filter(p => !registry.packs.has(p.id) && p.parcalar.some(q => q.kat === 'Kartlar')).map(p => paketMetni(p).catch(() => '')))) P.push(...parsePack(md))
  return (dil.en ? rehberEn : rehber)([...new Map(P.map(d => [d.id, d])).values()], registry.bekleyen().filter(d => d.kat !== 'Kartlar'))
}

// ---- üretim
const metni = (d: Diag) => `- ${cev(d.msg)}${d.line ? ` (${cev(`satır ${d.line}`)}${d.src === 'kod' ? ', ' + cev('Kod') : ''})` : ''}${d.coz ? ' ' + cev('Öneri:') + ' ' + cev(d.coz) : ''}`
/** Uygulanan devrenin hataları; hata yoksa senaryosu da denenir */
function denetle(): { sorun: string[]; denendi: boolean } {
  const s = getS(), h = s.diags.filter(d => d.sev === 'hata'); if (h.length) return { sorun: h.map(metni), denendi: false }
  if (!s.doc.senaryo.trim()) return { sorun: [], denendi: false }
  try { const r = runSenaryo(s.cc, s.doc.kod, s.doc.senaryo); return { denendi: true, sorun: r.ok ? [] : [...r.diags.map(metni), ...r.adimlar.filter(a => a.ok === false).map(a => `- ${cev('Senaryo')}, ${cev(`satır ${a.line}`)}: ${a.text}${a.msg ? ' → ' + cev(a.msg) : ''}`), ...r.simDiags.filter(d => d.sev === 'hata').map(metni)] } } catch (e: any) { return { sorun: ['- ' + e.message], denendi: true } }
}
async function sor(sag: SagId, model: string, sistem: string, M: Mesaj[]): Promise<string> {
  let metin = '', son = '', hata = '', n = 0; set({ is: 'yaz', satirlar: 0 })
  const r = await tasi.iste(sag, govde(sag, model, sistem, M), l => { const p = satir(l); if (p.metin) { metin += p.metin; const y = metin.split('\n').length; if (y !== n) set({ satirlar: n = y }) } if (p.son) son = p.son; if (p.hata) hata = p.hata })
  if ('err' in r) throw { msg: r.err, ayrinti: '' }
  if (r.status < 200 || r.status > 299) throw hataMetni(r.status, r.body)
  if (hata) throw hataMetni(0, JSON.stringify({ error: hata }))
  if (son === 'red') throw { msg: 'Yapay zekâ bu isteği yanıtlamadı. İsteğini başka sözcüklerle anlat.', ayrinti: '' }
  if (son === 'uzun') throw { msg: 'Yanıt yarıda kesildi: model daha uzun yazamıyor. Daha basit bir devre iste ya da başka bir model seç.', ayrinti: '' }
  return metin
}
let no = 0
export async function yap(istek: string, degis: boolean) {
  const { sag, model, duzelt } = get(), md = model[sag]; if (get().is || !istek.trim() || !md) return; const bu = ++no
  set({ is: 'yaz', tur: 0, satirlar: 0, bas: Date.now(), hata: null, sonuc: null })
  let belge = degis ? getS().doc.no : -1; const ilk = degis, gecmis = getS().past.length
  try {
    const sistem = await rehberTam(), M: Mesaj[] = [{ role: 'user', content: degis ? `${cev('Aşağıdaki DevreLab projesini isteğe göre değiştir ve dosyanın tamamını ver.')}\n\n${cev('İstek:')} ${istek.trim()}\n\n${writeDoc({ ...getS().doc, yerlesim: '' })}` : istek.trim() }]
    let enIyi: { dosya: string; sorun: string[]; denendi: boolean } | null = null, tur = 0
    for (; ; tur++) {
      set({ tur }); let ham: string
      try { ham = await sor(sag, md, sistem, M) } catch (e: any) { if (!enIyi || e.msg === 'DURDU') throw e; break } // düzeltme turu başarısız: çalışan ilk devre kalır
      if (bu !== no) return
      const dosya = yanitCoz(ham); if (!dosya) { if (enIyi) break; throw { msg: 'Yanıtta devre bulunamadı.', ayrinti: ham.trim().slice(0, 400) } }
      set({ is: 'dene' })
      // Beklerken kullanıcı başka bir belge açtıysa onun üstüne yazılmaz
      if (getS().doc.no === belge && (ilk || tur > 0)) degistir(dosya); else openDoc(dosya)
      belge = getS().doc.no; await paketBekle(); await new Promise(r => setTimeout(r, 30))
      const d = denetle(); if (!enIyi || d.sorun.length < enIyi.sorun.length) enIyi = { dosya, ...d }; else { degistir(enIyi.dosya); break }
      if (!d.sorun.length || !duzelt || tur >= 2) break
      M.push({ role: 'assistant', content: dosya }, { role: 'user', content: `${cev('DevreLab bu dosyada şu sorunları buldu:')}\n${d.sorun.slice(0, 20).join('\n')}\n\n${cev('Düzeltilmiş dosyanın tamamını ver.')}` })
    }
    set({ is: '', sonuc: { parca: getS().cc.comps.length, sorun: enIyi!.sorun, duzeltme: tur, denendi: enIyi!.denendi, adim: getS().past.length - gecmis } }); if (!get().acik) toast('Yapay zekânın devresi hazır')
  } catch (e: any) { if (bu !== no) return; const d = e?.msg === 'DURDU'; set({ is: '', hata: d ? null : e?.msg ? e : { msg: 'Beklenmeyen hata', ayrinti: String(e?.message ?? e) } }); if (!get().acik && !d) toast(e?.msg ?? 'Beklenmeyen hata', true) }
}
export function dur() { no++; tasi.dur(); set({ is: '' }) }
