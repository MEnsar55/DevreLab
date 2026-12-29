/** Masaüstü sürümünün (src-tauri/src/main.rs) sunduğu işlemler; tarayıcıda tanımsızdır */
import { Channel, invoke, isTauri } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'
import type { AgIstek, AgYanit } from '../core/sim/world'
export type WebGelen = { method: string; path: string; body: string }; export type WebGiden = { status: number; tur: string; body: string; bas: Record<string, string>; /** Gövde metin değil: her harf bir bayt */ ikili?: boolean }
export type Adres = { ad: string; url: string }
export type CipDurum = { id: string; mb: number; disk: number; kurulu: boolean }; export type KartDurum = { klasor: string; bos: number; araclar: boolean; cipler: CipDurum[] }
export type Port = { ad: string; usb: boolean; vid: number; pid: number; urun: string }
export type Acilan = { metin: string; ad: string; no: number }; export type Hata = { err: string }
const cagir = <T,>(k: string, a?: Record<string, unknown>) => invoke<T>(k, a).catch((e): Hata => ({ err: String(e) }))
export const masaustu = isTauri() ? {
  ac: () => cagir<Acilan | null>('ac'),
  kaydet: (metin: string, no: number | null, oneri: string) => cagir<{ no: number; ad: string } | null>('kaydet', { metin, no, oneri }),
  indir: async (ad: string, b: Blob) => invoke<string | null>('indir', new Uint8Array(await b.arrayBuffer()), { headers: { ad: encodeURIComponent(ad) } }).catch((e): Hata => ({ err: String(e) })),
  /** Seçilen STL, GLB ya da STEP'in projeye göre yolu; içerik ayrıca okunur */
  govdeSec: (no: number | null) => cagir<string | null>('govde_sec', { no }), govdeOku: (no: number | null, yol: string) => invoke<ArrayBuffer>('govde_oku', { no, yol }).catch((e): Hata => ({ err: String(e) })),
  dil: (en: boolean) => cagir<null>('dil', { en }),
  ag: (istek: AgIstek) => invoke<AgYanit>('ag', { istek }),
  /** Kartın sayfasını gerçek tarayıcıda açar, adresini döndürür */
  tarayicidaAc: (ac = true) => cagir<string>('tarayicida_ac', { ac }),
  webDinle: (f: (r: WebGelen) => Promise<WebGiden>) => listen<WebGelen & { id: number }>('web', async e => { const { id, ...r } = e.payload; await cagir('web_yanit', { id, yanit: await f(r) }) }),
  telefonAc: () => cagir<Adres[]>('telefon_ac'), telefonKapat: () => cagir<null>('telefon_kapat'), telefonDurum: () => cagir<Adres[]>('telefon_durum'),
  /** Yapay zekâ köprüsü: anahtar yalnız gönderilir, geri okunamaz */
  yz: {
    durum: () => cagir<{ id: string; adres: string }[]>('yz_durum'), anahtar: (id: string, anahtar: string, adres: string) => cagir<null>('yz_anahtar', { id, anahtar, adres }), site: (id: string) => cagir<null>('yz_site', { id }), dur: () => void cagir('yz_dur'),
    iste: (id: string, govde: string | null, f: (l: string) => void) => { const kanal = new Channel<string>(); kanal.onmessage = f; return cagir<{ status: number; body: string }>('yz_iste', { id, govde, kanal }) },
  },
  kart: {
    durum: () => cagir<KartDurum>('kart_durum'), klasor: () => cagir<boolean>('kart_klasor'), kur: (id: string) => cagir<null>('kart_kur', { id }), kaldir: (id: string) => cagir<null>('kart_kaldir', { id }), dur: () => cagir<null>('kart_dur'),
    yukle: (y: { cip: string; fqbn: string; kod: string; kutuphaneler: string[]; port: string | null; portsuz: boolean }) => cagir<string>('kart_yukle', { y }),
    olay: (f: (o: { tip: 'asama' | 'yuzde' | 'satir'; metin: string }) => void) => listen<{ tip: 'asama' | 'yuzde' | 'satir'; metin: string }>('kart', e => f(e.payload)),
    portlar: () => cagir<Port[]>('seri_portlar'), ac: (port: string, hiz: number) => cagir<number>('seri_ac', { port, hiz }), yaz: (metin: string) => cagir<null>('seri_yaz', { metin }), kapat: () => cagir<null>('seri_kapat'),
    seri: (f: (o: { no: number; b: number[]; bitti: boolean }) => void) => listen<{ no: number; b: number[]; bitti: boolean }>('seri', e => f(e.payload)),
  },
  /** Önce dinler, sonra hazır olduğunu bildirir; arada çift tıklanan dosya kaybolmaz */
  dinle: async (f: (d: Acilan | Hata) => void) => { await listen<Acilan | Hata>('dosya', e => f(e.payload)); const d = await cagir<Acilan | null>('hazir'); if (d) f(d) },
} : undefined
if (masaustu) {
  let oran = +(localStorage.getItem('devrelab:yakinlik') ?? 1) || 1; const uygula = () => { localStorage.setItem('devrelab:yakinlik', String(oran)); void cagir('yakinlik', { oran }) }
  if (oran !== 1) uygula()
  window.addEventListener('keydown', e => {
    if (e.key === 'F11') { e.preventDefault(); void cagir('tam_ekran') }
    else if ((e.ctrlKey || e.metaKey) && !e.altKey && ['+', '=', '-', '0'].includes(e.key)) { e.preventDefault(); oran = e.key === '0' ? 1 : Math.min(2.5, Math.max(0.6, +(oran + (e.key === '-' ? -0.1 : 0.1)).toFixed(2))); uygula() }
  })
}
