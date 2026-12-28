/** 3B gövde dosyaları: masaüstünde projenin yanından okunur; tarayıcıda seçilen dosya bu bilgisayarın deposunda saklanır. */
import { masaustu } from './masaustu'
import { dosyaNo } from './dosya'
const DB = () => new Promise<IDBDatabase>((ok, red) => { const r = indexedDB.open('devrelab-govde', 1); r.onupgradeneeded = () => r.result.createObjectStore('d'); r.onsuccess = () => ok(r.result); r.onerror = () => red(r.error) })
const islem = async <T,>(m: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> => { const d = await DB(); try { return await new Promise<T>((ok, red) => { const r = f(d.transaction('d', m).objectStore('d')); r.onsuccess = () => ok(r.result); r.onerror = () => red(r.error) }) } finally { d.close() } }
const bellek = new Map<string, ArrayBuffer>()
/** Hazır örneklerin gövdeleri uygulamayla birlikte gelir */
const ornekten = async (yol: string) => { const m = yol.match(/^(?:\.\.\/)?(govde\/[\w-]+\.(?:stl|glb|step))$/); if (!m) return null; const r = await fetch(new URL('ornekler/' + m[1], document.baseURI)).catch(() => null); return r?.ok && !/html/.test(r.headers.get('content-type') ?? '') ? r.arrayBuffer() : null }
export async function govdeGetir(yol: string): Promise<ArrayBuffer | { err: string }> { const r = await getir(yol); return 'err' in r ? await ornekten(yol) ?? r : r }
async function getir(yol: string): Promise<ArrayBuffer | { err: string }> {
  if (masaustu) { const r = await masaustu.govdeOku(dosyaNo(), yol); if (!('err' in r)) return r; const y = bellek.get(yol); return y ?? r }
  if (location.hash.startsWith('#goruntu=')) { const r = await fetch('/__dosya/' + yol.split('/').map(encodeURIComponent).join('/')); return r.ok ? r.arrayBuffer() : { err: 'yok' } }
  const b = bellek.get(yol) ?? await islem('readonly', s => s.get(yol)).catch(() => undefined) as ArrayBuffer | undefined; return b ?? { err: 'yok' }
}
/** Kullanıcıya dosya seçtirir; projeye yazılacak yolu ve içeriği verir */
export async function govdeSec(): Promise<{ yol: string; buf: ArrayBuffer } | { err: string } | null> {
  if (masaustu) { const y = await masaustu.govdeSec(dosyaNo()); if (!y) return null; if (typeof y !== 'string') return y; const b = await masaustu.govdeOku(dosyaNo(), y); return 'err' in b ? b : { yol: y, buf: b } }
  return new Promise(ok => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.stl,.glb,.step,.stp'; i.oncancel = () => ok(null); i.onchange = async () => { const f = i.files?.[0]; ok(f ? await govdeKoy(f) : null) }; i.click() })
}
export async function govdeKoy(f: File, yol = f.name) { const buf = await f.arrayBuffer(); bellek.set(yol, buf); if (!masaustu) await islem('readwrite', s => s.put(buf, yol)).catch(() => { }); return { yol, buf } }
