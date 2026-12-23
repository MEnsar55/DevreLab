import { registry, type PaketBilgi } from '../core/registry'
/** Paket sunucusu: herhangi bir ücretsiz statik barındırma. VITE_PAKET_URL ile değiştirilebilir. */
export const SUNUCU: string = (import.meta.env.VITE_PAKET_URL as string | undefined) ?? new URL('paketler/', document.baseURI).href
const K = 'devrelab:paket:'
export function yukluPaketler(): { id: string; surum: string }[] { const o = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i)!; if (k.startsWith(K)) { try { const p = JSON.parse(localStorage.getItem(k)!); registry.install(k.slice(K.length), p.md); o.push({ id: k.slice(K.length), surum: p.surum }) } catch { localStorage.removeItem(k) } } } return o }
export async function dizinAl(): Promise<PaketBilgi[]> {
  try { const r = await fetch(SUNUCU + 'index.json', { cache: 'no-cache' }); if (!r.ok) throw Error('HTTP ' + r.status); const j = await r.json(); registry.index = j.paketler; localStorage.setItem('devrelab:dizin', JSON.stringify(j.paketler)); return j.paketler } catch (e) { const c = localStorage.getItem('devrelab:dizin'); if (c) return registry.index = JSON.parse(c); throw e }
}
/** Paketin doğrulanmış metni */
export async function paketMetni(p: PaketBilgi): Promise<string> {
  const r = await fetch(SUNUCU + p.dosya); if (!r.ok) throw Error(`${p.ad} indirilemedi (HTTP ${r.status}).`); const md = (await r.text()).replace(/\r\n/g, '\n')
  if (crypto.subtle) { const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(md)))].map(x => x.toString(16).padStart(2, '0')).join(''); if (h !== p.sha256) throw Error(`${p.ad} doğrulanamadı: dosya beklenenden farklı.`) }
  return md
}
export async function paketKur(p: PaketBilgi) {
  const md = await paketMetni(p)
  registry.install(p.id, md); localStorage.setItem(K + p.id, JSON.stringify({ surum: p.surum, md }))
}
export function paketSil(id: string) { registry.remove(id); localStorage.removeItem(K + id) }
