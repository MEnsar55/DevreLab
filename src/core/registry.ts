import { PARTS } from './parts'
import { modelKur, parseBoard } from './boards'
import { sozlukEkle } from './ceviri'
import { EK } from './mcu/kutuphane'
import { BLOK, tipDiger, tipTr } from './ingilizce'
import type { Diag, PartDef } from './types'
export interface PaketBilgi { id: string; ad: string; surum: string; aciklama: string; dosya: string; boyut: number; sha256: string; en?: string; kutuphane?: string[]; parcalar: { id: string; ad: string; takma: string[]; en?: string; pin?: string; kat?: string; girdi?: string }[] }
export const norm = (s: string) => s.toLowerCase().replace(/i̇/g, 'i').replace(/[ıİ]/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c')
export function blocks(md: string) { return [...md.replace(/\r\n/g, '\n').matchAll(/^```[ \t]*([^\n]*)\n([\s\S]*?)^```[ \t]*$/gm)].map(m => ({ lang: norm(m[1].trim().split(/\s+/)[0] || ''), info: m[1].trim(), body: m[2], index: m.index!, len: m[0].length, line: md.slice(0, m.index).split('\n').length })) }
export function parsePack(md: string, diags: Diag[] = []): PartDef[] { return blocks(md).map(b => ({ ...b, lang: BLOK[b.lang] ?? b.lang })).filter(b => b.lang === 'kart' || b.lang === 'parca').map(b => parseBoard(b.body, b.lang as any, diags, b.line)).filter((x): x is PartDef => !!x) }

/** ```kutuphane BASLIK.h Arduino kütüphane adı``` blokları: ilk satırı `// ozet` ise rehbere yazılır */
const kutuphaneler = (md: string) => blocks(md).filter(b => b.lang === 'kutuphane').map(b => { const [, h, ...ad] = b.info.split(/\s+/); return { h, ad: ad.join(' '), kod: b.body, ozet: b.body.match(/^\/\/\s*(.+)/)?.[1] ?? '', en: b.body.match(/^\/\/ en: (.+)/m)?.[1] ?? '' } })
/** Kurulu parçalar: çekirdek + indirilen paketler. */
export class Registry {
  private map = new Map<string, PartDef>(); packs = new Map<string, PartDef[]>(); index: PaketBilgi[] = []
  constructor() { this.rebuild() }
  private rebuild() { this.map.clear(); for (const d of [...PARTS, ...[...this.packs.values()].flat()]) { for (const a of [d.id, ...d.alias]) { const k = norm(a); if (!this.map.has(k) || a === d.id) this.map.set(k, d) } } for (const d of [...new Set(this.map.values())]) for (const a of tipDiger(d.id)) if (!this.map.has(a)) this.map.set(a, d) }
  install(id: string, md: string) { const L = parsePack(md).map(d => modelKur(d, id => PARTS.find(q => q.id === id))); this.packs.set(id, L); this.temizle(id); for (const k of kutuphaneler(md)) EK.set(k.h, { paket: id, kod: k.kod, ad: k.ad, ozet: k.ozet, en: k.en }); sozlukEkle(L.flatMap(d => d.en ? [[d.ad, d.en[0]], [d.acik, d.en[1]]] as [string, string][] : [])); this.rebuild() }
  private temizle(id: string) { for (const [h, k] of EK) if (k.paket === id) EK.delete(h) }
  /** Paket listesi gelince kurulu olmayan parçaların adları da çevrilebilir */
  dizin(L: PaketBilgi[]) { this.index = L; sozlukEkle(L.flatMap(p => { const [a, b] = (p.en ?? '').split(/\s*\|\s*/); return [[p.ad, a], [p.aciklama, b], ...p.parcalar.map(q => [q.ad, q.en ?? ''])] as [string, string][] })) }
  /** Kurulu olmayan paketlerdeki parçalar */
  bekleyen() { return this.index.filter(p => !this.packs.has(p.id)).flatMap(p => p.parcalar.filter(x => !this.map.has(norm(x.id))).map(x => ({ ...x, paket: p.id, paketAd: p.ad }))) }
  /** Kodun istediği kütüphane hangi pakette? */
  kutuphanePaketi(h: string) { return this.index.find(p => !this.packs.has(p.id) && p.kutuphane?.includes(h)) }
  remove(id: string) { this.packs.delete(id); this.temizle(id); this.rebuild() }
  get(name: string) { return this.map.get(norm(name)) }
  all() { return [...new Set(this.map.values())] }
  names() { return [...this.map.keys()] }
  /** Kurulu olmayan bir parça hangi pakette? */
  whichPack(name: string) { const n = tipTr(norm(name)) ?? norm(name); return this.index.find(p => !this.packs.has(p.id) && p.parcalar.some(x => norm(x.id) === n || x.takma.some(t => norm(t) === n))) }
}
export const registry = new Registry()
