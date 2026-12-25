import { getS, openDoc, setS, toast } from './store'
import { writeDoc } from '../core/dsl'
import { dosyaCoz, yanitCoz } from '../core/yanit'
import { masaustu, type Acilan, type Hata } from './masaustu'
import { dil, t as cev } from '../core/ceviri'
/** Kaydedildiyse true; masaüstünde kullanıcı vazgeçebilir */
export async function indir(ad: string, b: Blob | string): Promise<boolean> {
  const B = typeof b === 'string' ? new Blob([b], { type: 'text/plain;charset=utf-8' }) : b
  if (masaustu) { const r = await masaustu.indir(ad, B); if (typeof r === 'string') toast(`${r} kaydedildi`); else if (r) toast('Kaydedilemedi: ' + r.err, true); return typeof r === 'string' }
  const u = URL.createObjectURL(B), a = document.createElement('a'); a.href = u; a.download = ad; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); return true
}
const slug = () => getS().doc.baslik.replace(/[\\/:*?"<>|]+/g, '').trim() || cev('devre')
/** Belge kimliği → diskteki dosya. Örnek açınca ya da yapıştırınca kimlik değişir, önceki dosyanın üstüne yazılmaz. */
const dosyalar = new Map<number, any>(), kimlik = () => getS().doc.no ?? 0
const MD = { get description() { return cev('Devre projesi') }, accept: { 'text/markdown': ['.md', '.devre'] } }
export function dosyadanAc(d: Acilan | Hata) { if ('err' in d) return toast('Dosya açılamadı: ' + d.err, true); openDoc(dosyaCoz(d.metin), d.ad); dosyalar.set(kimlik(), d.no) }
export async function ac() {
  if (masaustu) { const d = await masaustu.ac(); if (d) dosyadanAc(d); return }
  const w = window as any
  if (w.showOpenFilePicker) { try { const [f] = await w.showOpenFilePicker({ types: [{ description: MD.description, accept: { 'text/markdown': ['.md', '.devre', '.txt'] } }] }), q = await f.getFile(); openDoc(dosyaCoz(await q.text()), q.name); dosyalar.set(kimlik(), f) } catch (e: any) { if (e.name !== 'AbortError') toast('Dosya açılamadı', true) } }
  else { const i = document.createElement('input'); i.type = 'file'; i.accept = '.md,.devre,.txt'; i.onchange = async () => { const f = i.files?.[0]; if (f) openDoc(dosyaCoz(await f.text()), f.name) }; i.click() }
}
/** Açık belgenin masaüstündeki dosya numarası: gövde dosyaları onun yanında aranır */
export const dosyaNo = (): number | null => { const n = dosyalar.get(kimlik()); return typeof n === 'number' ? n : null }
export async function kaydet(yeni = false) {
  const s = writeDoc(getS().doc), k = kimlik(), eski = yeni ? undefined : dosyalar.get(k), w = window as any
  if (masaustu) { const r = await masaustu.kaydet(s, eski ?? null, slug() + '.md'); if (!r) return; if ('err' in r) return toast('Kaydedilemedi: ' + r.err, true); dosyalar.set(k, r.no); return toast(`${r.ad} kaydedildi`) }
  if (!w.showSaveFilePicker) return void indir(slug() + '.md', s)
  try { const h = eski ?? await w.showSaveFilePicker({ suggestedName: slug() + '.md', types: [{ description: MD.description, accept: MD.accept }] }), f = await h.createWritable(); await f.write(s); await f.close(); dosyalar.set(k, h); toast('Kaydedildi') } catch (e: any) { if (e.name !== 'AbortError') toast('Kaydedilemedi: ' + e.message, true) }
}
const REHBER_ADI = () => dil.en ? 'AI_GUIDE.md' : 'YAPAY_ZEKA_REHBERI.md'
const rehberMetni = () => import('./yz').then(m => m.rehberTam())
export const rehberIndir = async () => indir(REHBER_ADI(), await rehberMetni())
export async function rehberKopyala() { const m = await rehberMetni(); try { await navigator.clipboard.writeText(m); toast('Rehber kopyalandı. Yapay zekâya yapıştırıp ne istediğini yaz.') } catch { void indir(REHBER_ADI(), m) } }
export async function yapistir() { try { const t = yanitCoz(await navigator.clipboard.readText()); if (!t) return toast('Panoda devre metni bulunamadı', true); openDoc(t, 'Panodaki devre') } catch { toast('Panoya erişim izni verilmedi', true) } }
export function gorsel() { const g = document.querySelector('#sahne') as SVGGElement | null; if (!g) return toast('Görseli Devre veya Şema sekmesinden al', true); void svgResim(g).then(q => typeof q === 'string' ? indir(slug() + '.svg', q) : indir(slug() + '.png', q)) }
/** SVG sahnesini kendi renkleriyle PNG'ye çevirir; olmazsa SVG metnini verir */
export function svgResim(g: SVGGElement, boy?: [number, number]): Promise<Blob | string> { return new Promise(son => { const s = g.closest('svg')!.cloneNode(true) as SVGSVGElement, b = g.getBBox(), src = [g, ...g.querySelectorAll('*')], c = s.querySelector(g.id ? '#' + g.id : ':scope > g')!, dst = [c, ...c.querySelectorAll('*')]; src.forEach((e, i) => { const q = getComputedStyle(e); for (const p of ['fill', 'stroke', 'stroke-width', 'opacity', 'stroke-linecap', 'stroke-linejoin', 'font-size', 'font-family', 'font-weight', 'text-anchor', 'fill-opacity', 'stroke-opacity', 'paint-order', 'stroke-dasharray', 'display', 'visibility']) (dst[i] as SVGElement).style.setProperty(p, q.getPropertyValue(p)) }); c.removeAttribute('transform'); const tanim = document.querySelector('#metal')?.closest('defs'); if (tanim && !s.querySelector('#metal')) s.prepend(tanim.cloneNode(true)); s.querySelector(':scope > rect')?.remove(); const VW = b.width + 40, VH = b.height + 40; s.setAttribute('viewBox', `${b.x - 20} ${b.y - 20} ${VW} ${VH}`); const W = boy?.[0] ?? Math.min(4000, Math.max(1600, VW * 2)); s.setAttribute('width', String(W)); s.setAttribute('height', String(boy?.[1] ?? W * VH / VW)); const x = new XMLSerializer().serializeToString(s), im = new Image(); im.onload = () => { const k = document.createElement('canvas'); k.width = im.width; k.height = im.height; const t = k.getContext('2d')!; t.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--kagit') || '#fff'; t.fillRect(0, 0, k.width, k.height); t.drawImage(im, 0, 0); try { k.toBlob(q => son(q ?? x)) } catch { son(x) } }; im.onerror = () => son(x); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(x); void setS }) }
