import { PARTS } from './parts'
import { parseBoard } from './boards'
import { BLOK, tipDiger, tipTr } from './ingilizce'
import type { Diag, PartDef } from './types'
export interface PaketBilgi { id: string; ad: string; surum: string; aciklama: string; dosya: string; boyut: number; sha256: string; parcalar: { id: string; ad: string; takma: string[] }[] }
export const norm = (s: string) => s.toLowerCase().replace(/i̇/g, 'i').replace(/[ıİ]/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c')
export function blocks(md: string) { return [...md.replace(/\r\n/g, '\n').matchAll(/^```[ \t]*([^\n]*)\n([\s\S]*?)^```[ \t]*$/gm)].map(m => ({ lang: norm(m[1].trim().split(/\s+/)[0] || ''), info: m[1].trim(), body: m[2], index: m.index!, len: m[0].length, line: md.slice(0, m.index).split('\n').length })) }
export function parsePack(md: string, diags: Diag[] = []): PartDef[] { return blocks(md).map(b => ({ ...b, lang: BLOK[b.lang] ?? b.lang })).filter(b => b.lang === 'kart' || b.lang === 'parca').map(b => parseBoard(b.body, b.lang as any, diags, b.line)).filter((x): x is PartDef => !!x) }

/** Kurulu parçalar: çekirdek + indirilen paketler. */
export class Registry {
  private map = new Map<string, PartDef>(); packs = new Map<string, PartDef[]>(); index: PaketBilgi[] = []
  constructor() { this.rebuild() }
  private rebuild() { this.map.clear(); for (const d of [...PARTS, ...[...this.packs.values()].flat()]) { for (const a of [d.id, ...d.alias]) { const k = norm(a); if (!this.map.has(k) || a === d.id) this.map.set(k, d) } } for (const d of [...new Set(this.map.values())]) for (const a of tipDiger(d.id)) if (!this.map.has(a)) this.map.set(a, d) }
  install(id: string, md: string) { this.packs.set(id, parsePack(md)); this.rebuild() }
  remove(id: string) { this.packs.delete(id); this.rebuild() }
  get(name: string) { return this.map.get(norm(name)) }
  all() { return [...new Set(this.map.values())] }
  names() { return [...this.map.keys()] }
  /** Kurulu olmayan bir parça hangi pakette? */
  whichPack(name: string) { const n = tipTr(norm(name)) ?? norm(name); return this.index.find(p => !this.packs.has(p.id) && p.parcalar.some(x => norm(x.id) === n || x.takma.some(t => norm(t) === n))) }
}
export const registry = new Registry()
