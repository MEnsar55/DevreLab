/** Benzetilen kartın web sunucusuna erişim: uygulama içi panel ve gerçek tarayıcı */
import { getS, toast } from './store'
import { dil, t as cev } from '../core/ceviri'
import { masaustu, type Adres, type WebGelen, type WebGiden } from './masaustu'
export type WebCevap = WebGiden & { path: string }
import { ikili } from '../core/sim/kamera'
/** Karta HTTP isteği gönderir; yönlendirmeleri k kez izler */
export function gonder(id: string, method: string, path: string, body: string, k = 5): Promise<WebCevap> {
  return new Promise((ok, red) => {
    const w = getS().world, q = w?.web.get(id); if (!w || !q) return red(Error('Kart çalışmıyor ya da web sunucusu açık değil.'))
    const t = setTimeout(() => { const i = q.indexOf(r); if (i >= 0) q.splice(i, 1); red(Error('Kart 10 saniye içinde yanıt vermedi. loop() içinde server.handleClient() çağrılıyor mu?')) }, 10000)
    const r = { method, path, body, cevap: (status: number, tur: string, b: string, bas: Record<string, string>) => {
      clearTimeout(t)
      if (status >= 300 && status < 400 && bas.location && k > 0) { let p = bas.location; try { const u = new URL(p, 'http://kart' + path); p = u.pathname + u.search } catch { /* olduğu gibi */ } gonder(id, 'GET', p, '', k - 1).then(ok, red) }
      else ok({ status, tur, body: b, bas, path, ikili: ikili(tur) })
    } }
    q.push(r)
  })
}
/** Gerçek telefonda ilk açılacak sayfa: kartın kendi web sayfası ya da sanal telefon */
let hedef: 'kart' | 'telefon' = 'kart'; export const hedefSec = (h: typeof hedef) => { hedef = h }
const git = (location: string): WebGiden => ({ status: 303, tur: 'text/plain', body: '', bas: { location, 'cache-control': 'no-store' } })
async function telefonYolu(r: WebGelen): Promise<WebGiden | null> {
  const yol = r.path.split('?')[0]; if (yol === '/telefon/kart') { hedef = 'kart'; return git('/') } if (yol === '/' && r.method === 'GET' && (hedef === 'telefon' || !getS().world?.web.size) && (await import('./telefon')).telVar()) return git('/telefon')
  if (!/^\/telefon(\/|$)/.test(yol)) return null; const T = await import('./telefon'), js = (o: unknown): WebGiden => ({ status: 200, tur: 'application/json; charset=utf-8', body: JSON.stringify(o), bas: { 'cache-control': 'no-store' } })
  if (yol === '/telefon/durum') return js(T.telDurum()); if (yol === '/telefon/is' && r.method === 'POST') { let o: any; try { o = JSON.parse(r.body) } catch { return js({ hata: '?' }) } return js({ hata: cev(T.telIs(o)) }) }
  return { status: 200, tur: 'text/html; charset=utf-8', body: T.telSayfa(), bas: { 'cache-control': 'no-store' } }
}
let son = -Infinity
/** Tarayıcı kartın sayfasını kullanıyor: pencere arkada kalsa da simülasyon sürmeli */
export const tarayiciKullaniyor = () => performance.now() - son < 30000
const kac = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const bekleme = (m: string): WebGiden => ({ status: 503, tur: 'text/html; charset=utf-8', bas: { 'cache-control': 'no-store' }, body: `<!doctype html><html lang="${dil.en ? 'en' : 'tr'}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="2"><title>${cev('Kart bekleniyor')}</title><body style="font:18px system-ui;background:#1a1d20;color:#e6e8ea;display:grid;place-content:center;min-height:90vh;text-align:center;padding:16px"><h1 style="font-size:24px">${cev('Karta ulaşılamıyor')}</h1><p>${kac(cev(m))}</p><p style="color:#9aa0a6">${cev('Hazır olunca bu sayfa kendiliğinden açılır.')}</p>` })
/** Sayfadaki kart adresleri (192.168.…) bu bilgisayarda bulunmaz; aynı siteye çevrilir */
const yerel = (s: string) => s.replace(/(?:https?:)?\/\/192\.168\.(?:1\.42|4\.1)(?::80)?(?![\d.:])/g, '')
export async function karsila(r: WebGelen): Promise<WebGiden> {
  son = performance.now(); { const t = await telefonYolu(r); if (t) return t } const s = getS(), id = s.world && [...s.world.web.keys()][0]
  if (!s.world) return bekleme("Simülasyon çalışmıyor. DevreLab'da Çalıştır'a bas."); if (s.paused) return bekleme("Simülasyon duraklatıldı. DevreLab'da devam ettir."); if (!id) return bekleme('Kart henüz web sunucusunu başlatmadı.')
  try { const y = await gonder(id, r.method, r.path, r.body, 0), bas: Record<string, string> = { 'cache-control': 'no-store', ...y.bas }; if (bas.location) bas.location = yerel(bas.location) || '/'; const html = /html/i.test(y.tur); return { status: y.status, tur: /charset/i.test(y.tur) || !/^text\//i.test(y.tur) ? y.tur : y.tur + '; charset=utf-8', body: html ? yerel(y.body) : y.body, bas, ikili: y.ikili } } catch (e: any) { return bekleme(e.message) }
}
let dinliyor: Promise<unknown> | null = null
export async function tarayicidaAc() { if (!masaustu) return; await (dinliyor ??= masaustu.webDinle(karsila)); const u = await masaustu.tarayicidaAc(); toast(typeof u === 'string' ? `Tarayıcıda açıldı: ${u}` : 'Tarayıcı açılamadı: ' + u.err, typeof u !== 'string') }
/** Kartın sayfasını aynı Wi-Fi'daki telefona açar; adreslerdeki anahtarı bilmeyen giremez */
export async function telefonAc(): Promise<Adres[]> { if (!masaustu) return []; await (dinliyor ??= masaustu.webDinle(karsila)); const a = await masaustu.telefonAc(); if ('err' in a) { toast(a.err, true); return [] } return a }
