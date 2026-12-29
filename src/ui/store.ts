import { create } from 'zustand'
import { appendLines, baglantiMi, compText, emptyDoc, parseCircuit, parseCustoms, parseDoc, parseKablolar, parsePlacement, removeFrom, setLine, tipYaz, ucDegistir, writeDoc, writeKablolar, writePlacement, type Doc } from '../core/dsl'
import { registry, type PaketBilgi } from '../core/registry'
import { autoLayout } from '../core/layout'
import { applyPlugs, pinPos } from '../core/geom'
import { buildNets, type Netlist } from '../core/netlist'
import { routeWires, tasinanYol, type KabloYolu, type Route } from '../core/router'
import type { Compiled } from '../core/mcu/codegen'
import { derle } from '../core/mcu/derle'
import { erc, nextId } from '../core/erc'
import { World } from '../core/sim/world'
import type { Circuit, Diag, PartDef, Wire } from '../core/types'
import { dizinAl, paketKur, paketSil, yukluPaketler } from './paket'
import { gucHesapla, type Guc } from '../core/guc'
import { malzemeCoz } from '../core/malzeme'
import { sistemCoz } from '../core/sistem/sistem'
import { sekilCoz } from '../core/sistem/sekil'
import type { Adim } from '../core/senaryo'
import type { Ag } from '../core/sim/world'
import { tarayiciKullaniyor } from './web'
import { agIste } from './ag'
import { btKodu } from '../core/telefonKomut'
import { dinlen, dondur, hareketli, type Don } from './donus'
import { dil, t as cev } from '../core/ceviri'
import { dilUygula, type Dil } from './dil/dil'

export interface Built { cc: Circuit; nl: Netlist; routes: Route[]; /** Elle çekilmiş kablo yolları */ elle: Map<Wire, KabloYolu>; customs: PartDef[]; diags: Diag[]; compiled: Map<string, Compiled>; guc: Guc }
export type Tab = 'devre' | 'sema' | 'tahta' | 'pcb' | '3b' | 'sistem'
export type Metin = 'bag' | 'ozel' | 'sistem' | 'malzeme' | 'sekil'
interface S extends Built {
  doc: Doc; past: Doc[]; future: Doc[]; tab: Tab; right: 'devre' | 'kod' | 'senaryo'; metin: Metin; sistemDiags: Diag[]; /** Çizilen gövde: Sistem sekmesinde düzenleyicisi açık olan */ sekilAd: string; /** Hesaplanan şeklin iletileri */ sekilDiags: Diag[]; bottom: 'sorun' | 'tel' | 'guc' | 'malzeme' | 'seri' | 'osilo' | 'izle' | 'test' | 'ag' | 'kart'; agMod: Ag['mod']; left: 'parca' | 'paket'; sel: Set<string>; selWire: Wire | null; hoverNet: number
  kodKart: string; world: World | null; running: boolean; paused: boolean; speed: number; rate: number; tick: number; /** Benzetim durduktan sonra yavaşlayan parçaların kare sayacı */ don: number; inputs: Record<string, Record<string, any>>; simDiags: Diag[]
  packs: { id: string; surum: string }[]; index: PaketBilgi[]; indexErr: string; busy: string; toast: { msg: string; err?: boolean } | null; tema: 'koyu' | 'acik'; ghost: string | null; test: { adimlar: Adim[]; diags: Diag[]; ok: boolean } | null; goLine: { t: 'devre' | 'kod' | 'senaryo' | 'sistem' | 'malzeme' | 'sekil'; n: number; k: number } | null; volt: boolean; fit: number; probes: { net: number; name: string; col: string }[]; acilis: boolean; ver: number; dil: Dil
}
const yerYaz = (cs: Circuit['comps'], elle: Map<Wire, KabloYolu>) => [writePlacement(cs), writeKablolar(elle)].filter(Boolean).join('\n')
const cCache = new Map<string, Compiled>(); let gKey = '', gVal: Pick<Built, 'cc' | 'nl' | 'routes' | 'elle' | 'customs'> & { d: Diag[]; yer: string } | null = null
function build(doc: Doc, ver: number): Built & { yer: string } {
  const key = [ver, doc.devre, doc.yerlesim, ...doc.kartlar].join('\u0001')
  if (key !== gKey || !gVal) {
    const d: Diag[] = [], customs = parseCustoms(doc, d), cc = parseCircuit(doc.devre, registry, customs); d.push(...cc.diags); parsePlacement(doc.yerlesim, cc.comps); applyPlugs(cc); if (cc.comps.some(c => !c.placed)) autoLayout(cc)
    const nl = buildNets(cc), elle = parseKablolar(doc.yerlesim, cc), routes = routeWires(cc, nl, [], { elle }); gVal = { cc, nl, routes, elle, customs, d, yer: yerYaz(cc.comps, elle) }; gKey = [ver, doc.devre, gVal.yer, ...doc.kartlar].join('\u0001')
  }
  const { cc, nl, routes, elle, customs, d } = gVal, compiled = new Map<string, Compiled>(), boards = cc.comps.filter(c => cc.defs.get(c.id)!.board)
  boards.forEach((b, i) => { const src = doc.kod[b.id] ?? (i === 0 ? doc.kod[''] : ''); if (!src?.trim()) return; const def = cc.defs.get(b.id)!, k = def.id + ver + '\u0001' + src; let c = cCache.get(k); if (!c) { c = derle(src, def.board!); if (cCache.size > 40) cCache.clear(); cCache.set(k, c) } compiled.set(b.id, c) })
  const guc = gucHesapla(cc, nl), sis = doc.sistem.trim() ? sistemCoz(doc.sistem, cc, Object.keys(doc.sekil)).diags : [], skl = Object.entries(doc.sekil).flatMap(([k, v]) => sekilCoz(v, k, doc.sekil).diags), mal = doc.malzeme.trim() ? malzemeCoz(doc.malzeme, cc).diags : []
  const diags = [...d, ...sis, ...skl, ...mal, ...[...compiled].flatMap(([id, c]) => c.diags.map(x => ({ ...x, comps: [id] }))), ...erc(cc, nl, compiled)]; const R = { hata: 0, uyari: 1, bilgi: 2 }; diags.sort((a, b) => R[a.sev] - R[b.sev])
  return { cc, nl, routes, elle, customs, diags, compiled, guc, yer: gVal.yer }
}
const saved = localStorage.getItem('devrelab:doc'); const packs0 = yukluPaketler()
const doc0 = saved ? parseDoc(saved).doc : emptyDoc(); const b0 = build(doc0, 0); doc0.yerlesim = b0.yer
export const useS = create<S>(() => ({ ...b0, doc: doc0, past: [], future: [], tab: 'devre', right: 'devre', metin: 'bag', sistemDiags: [], sekilAd: '', sekilDiags: [], bottom: 'sorun', left: 'parca', sel: new Set(), selWire: null, hoverNet: -1, kodKart: '', world: null, running: false, paused: false, speed: 1, rate: 1, tick: 0, don: 0, inputs: {}, simDiags: [], packs: packs0, index: [], indexErr: '', busy: '', toast: null, tema: (localStorage.getItem('devrelab:tema') as any) ?? 'koyu', ghost: null, test: null, goLine: null, volt: false, agMod: 'sanal', fit: 0, probes: [], acilis: !saved, ver: 0, dil: dil.en ? 'en' : 'tr' }))
const get = useS.getState, set = useS.setState
let tt = 0; export const toast = (msg: string, err = false) => { set({ toast: { msg: cev(msg), err } }); clearTimeout(tt); tt = window.setTimeout(() => set({ toast: null }), err ? 7000 : 3200) }
let st = 0; const save = () => { clearTimeout(st); st = window.setTimeout(() => localStorage.setItem('devrelab:doc', writeDoc(get().doc)), 300) }
window.addEventListener('beforeunload', () => localStorage.setItem('devrelab:doc', writeDoc(get().doc)))
let coT = 0, coK = ''
/** Tüm değişikliklerin tek kapısı. merge: ardışık yazımları tek geri-al adımında toplar */
export function edit(f: (d: Doc) => Partial<Doc>, merge = '') {
  const s = get(), p = f(s.doc), doc = { ...s.doc, ...p }, now = Date.now(), co = merge && merge === coK && now - coT < 1200; coK = merge; coT = now
  if ('yerlesim' in p) otoYer = -1
  const past = co ? s.past : [...s.past.slice(-199), s.doc]; if (s.world && ('devre' in p || 'kod' in p || 'kartlar' in p)) stop()
  let b = build(doc, s.ver); doc.yerlesim = b.yer; const ids = new Set(b.cc.comps.map(c => c.id)); set({ ...b, doc, past, future: [], sel: new Set([...s.sel].filter(x => ids.has(x))), selWire: null, probes: s.probes.filter(x => x.net < b.nl.nets.length), ...('devre' in p || 'sistem' in p || 'pcb' in p || 'kartlar' in p ? { sistemDiags: [] } : {}), test: 'devre' in p || 'kod' in p || 'senaryo' in p ? null : s.test }); save(); void eksikPaket()
}
const restore = (doc: Doc, past: Doc[], future: Doc[]) => { stop(); const b = build(doc, get().ver); set({ ...b, doc: { ...doc, yerlesim: b.yer }, past, future, selWire: null, test: null, probes: [] }); coK = ''; save() }
export const undo = () => { const s = get(), d = s.past.at(-1); if (d) restore(d, s.past.slice(0, -1), [s.doc, ...s.future]) }
export const redo = () => { const s = get(), d = s.future[0]; if (d) restore(d, [...s.past, s.doc], s.future.slice(1)) }
export function refresh(bastan = false) { const s = get(), ver = s.ver + 1, b = build(bastan ? { ...s.doc, yerlesim: '' } : s.doc, ver); set({ ...b, ver, doc: { ...s.doc, yerlesim: b.yer } }) }
let belgeSay = 0, otoYer = -1 // yerleşimi uygulamanın seçtiği belge: eksik paket kurulunca baştan yerleşir
export function openDoc(md: string, ad = '') {
  stop(); const { doc, diags } = parseDoc(md), s = get(), b = build(doc, s.ver); doc.yerlesim = b.yer; const oto = !md.match(/^```(yerlesim|layout)/m); doc.no = ++belgeSay; otoYer = oto ? doc.no : -1; savrulmaBitir(true); set({ agMod: 'sanal', ...b, doc, past: [...s.past, s.doc], future: [], sel: new Set(), selWire: null, inputs: {}, simDiags: [], sistemDiags: [], sekilAd: '', sekilDiags: [], test: null, probes: [], fit: s.fit + 1, acilis: false, kodKart: '', tab: ['3b', 'pcb', 'sistem', 'tahta'].includes(s.tab) ? s.tab : 'devre' }); save()
  if (diags.length) toast(diags[0].msg, true); else if (ad) toast(`${ad} açıldı`); void eksikPaket()
}
/** Açık belgenin içeriğini değiştirir: kaydedileceği dosya, parçaların yeri ve PCB çizimi korunur, tek adımda geri alınır */
export function degistir(md: string) { const { doc, diags } = parseDoc(md); edit(d => ({ devre: doc.devre, kod: doc.kod, kartlar: doc.kartlar.length ? doc.kartlar : d.kartlar, senaryo: doc.senaryo, baslik: doc.baslik, aciklama: doc.aciklama, pcb: doc.pcb || d.pcb, sistem: doc.sistem || d.sistem, sekil: Object.keys(doc.sekil).length ? doc.sekil : d.sekil, malzeme: doc.malzeme || d.malzeme, diger: doc.diger.length ? doc.diger : d.diger })); set({ fit: get().fit + 1, inputs: {}, simDiags: [], kodKart: '', acilis: false }); if (diags.length) toast(diags[0].msg, true) }
/** Gereken kart paketleri kurulana kadar bekler (en çok 20 sn) */
export async function paketBekle() { await eksikPaket(); for (let i = 0; i < 200 && get().busy; i++) await new Promise(r => setTimeout(r, 100)) }
// ---- paketler
export async function dizin() { try { set({ index: await dizinAl(), indexErr: '' }); await eksikPaket() } catch { set({ indexErr: 'Paket sunucusuna ulaşılamadı. İnternet bağlantını denetle.' }) } }
export async function kur(id: string, bastan = () => false) { const p = get().index.find(x => x.id === id); if (!p) return; set({ busy: id }); try { await paketKur(p); set({ packs: [...get().packs.filter(x => x.id !== id), { id, surum: p.surum }] }); refresh(bastan()); toast(`${p.ad} paketi kuruldu`) } catch (e: any) { toast(e.message, true) } finally { set({ busy: '' }) } }
export function kaldir(id: string) { stop(); paketSil(id); set({ packs: get().packs.filter(x => x.id !== id) }); denendi.add(id); refresh() }
const denendi = new Set<string>()
async function eksikPaket() { const s = get(); if (!s.index.length || s.busy) return; for (const d of s.cc.diags) if (d.kod === 'PAKET_GEREKLI') { const m = d.msg.match(/^"(.+?)"/)?.[1]; const p = m && registry.whichPack(m); if (p && !denendi.has(p.id)) { denendi.add(p.id); await kur(p.id, () => get().doc.no === otoYer && !get().running); set({ fit: get().fit + 1 }); return void eksikPaket() } } }
// ---- düzenleme
const pfx: Record<string, string> = { direnc: 'r', kondansator: 'c', elektrolitik: 'c', bobin: 'l', potansiyometre: 'pot', buton: 'btn', anahtar: 'sw', breadboard: 'bb', diyot: 'd', zener: 'z', npn: 'q', pnp: 'q', nmos: 'q', 'arduino-uno': 'uno', 'raspberry-pi-4': 'pi', 'raspberry-pi-5': 'pi', 'raspberry-pi-zero2w': 'pi', 'arduino-nano': 'nano', 'arduino-mega': 'mega' }
export function addPart(def: PartDef, x?: number, y?: number) {
  const { cc, doc } = get(); let id = pfx[def.id] ?? tipYaz(def.id).split('-')[0].replace(/^\d+/, 'ic'); id = def.board && !cc.comps.some(c => c.id === id) ? id : nextId(cc, id)
  edit(d => ({ devre: insertDecl(d.devre, `${id} = ${tipYaz(def.id)}`), yerlesim: x === undefined ? doc.yerlesim : appendLines(doc.yerlesim, [`${id} ${Math.round(x / 10) * 10},${Math.round(y! / 10) * 10}`]) })); set({ sel: new Set([id]) }); return id
}
const insertDecl = (s: string, l: string) => { const L = s.split('\n'); let i = -1; L.forEach((x, k) => { if (/^\s*[^\s#]+\s*=/.test(x) && !baglantiMi(x)) i = k }); if (i < 0) return l + (s.trim() ? '\n\n' + s : ''); L.splice(i + 1, 0, l); return L.join('\n') }
export function connect(a: { c: string; p: string }, b: { c: string; p: string }) { const { cc, nl } = get(); if (nl.at(a.c, a.p) === nl.at(b.c, b.p)) return toast('Bu iki pin zaten bağlı'); const L = cc.wires.length; edit(d => ({ devre: (L || !d.devre.trim() ? d.devre : d.devre.trimEnd() + '\n').trimEnd() + `${L ? '' : '\n'}\n${a.c}.${a.p} > ${b.c}.${b.p}` })) }
export function del() { const s = get(); if (!s.sel.size && !s.selWire) return; edit(d => ({ devre: removeFrom(d.devre, s.cc, s.sel, new Set(s.selWire ? [s.selWire] : [])) })); set({ sel: new Set(), selWire: null }) }
export function move(pos: Map<string, { x: number; y: number; rot?: number }>) {
  const { cc } = get(), unplug = new Set<string>(), add: string[] = []
  for (const [id, p] of pos) { const c = cc.comps.find(c => c.id === id)!; if (c.plug) unplug.add(id); const d = cc.defs.get(id)!; if (d.id === 'breadboard') continue; const n = { ...c, ...p, rot: (p.rot ?? c.rot) as any }, [hx, hy] = pinPos(n, d, d.pins[0]); for (const b of cc.comps) if (b.type === 'breadboard' && !pos.has(b.id)) { const bd = cc.defs.get(b.id)!, h = bd.pins.find(q => { const [x, y] = pinPos(b, bd, q); return x === hx && y === hy }); if (h) { unplug.add(id); add.push(`${id} @ ${b.id}.${h.n}${n.rot ? ' ' + n.rot : ''}`) } } }
  const cs = cc.comps.map(c => { const p = pos.get(c.id); return p ? { ...c, ...p, rot: (p.rot ?? c.rot) as any, plug: undefined, placed: true } : c })
  // elle çekilmiş kablolar taşınan parçanın peşinden gelir
  const { routes, elle } = get(), yol = new Map(elle); for (const r of routes) if (elle.has(r.wire)) { const fark = (id: string): [number, number] => { const p = pos.get(id), c = cc.comps.find(c => c.id === id)!, b = c.plug && pos.get(c.plug.c), t = b && cc.comps.find(q => q.id === c.plug!.c)!; return p && (p.rot ?? c.rot) === c.rot ? [p.x - c.x, p.y - c.y] : t ? [b.x - t.x, b.y - t.y] : [0, 0] }, A = fark(r.wire.a.c), B = fark(r.wire.b.c); let q = r; for (const [id, f, g] of [[r.wire.a.c, A, B], [r.wire.b.c, B, A]] as const) if (f[0] || f[1]) { const ikisi = f[0] === g[0] && f[1] === g[1]; q = { ...q, pts: tasinanYol(q, new Set(ikisi ? [r.wire.a.c, r.wire.b.c] : [id]), f[0], f[1]) }; if (ikisi) break } const ic = q.pts.slice(1, -1); if (ic.length) yol.set(r.wire, { ...elle.get(r.wire)!, pts: ic }); else yol.delete(r.wire) }
  edit(d => ({ yerlesim: yerYaz(cs, yol), ...(unplug.size ? { devre: [...d.devre.split('\n').filter(l => { const m = l.match(/^\s*(\S+)\s*(?:@|takılı|takili)\s/); return !m || !unplug.has(m[1]) }), ...add].join('\n') } : {}) }), 'move' + [...pos.keys()].join())
}
/** Kablonun yolunu elle belirler; boş yol kabloyu yeniden otomatik yapar */
export function kabloCek(i: number, pts: [number, number][] | null) { const { cc, routes, elle } = get(), r = routes[i], m = new Map(elle); if (pts && pts.length > 2) m.set(r.wire, { a: r.a, b: r.b, pts: pts.slice(1, -1) }); else m.delete(r.wire); edit(() => ({ yerlesim: yerYaz(cc.comps, m) })); set({ selWire: get().routes[i]?.wire ?? null, sel: new Set() }) }
/** Kablonun bir ucunu başka pine takar: devre metni de değişir */
export function kabloTak(i: number, yan: 'a' | 'b', c: string, p: string) { const { cc, nl, routes } = get(), w = routes[i].wire, o = w[yan === 'a' ? 'b' : 'a']; if (nl.at(c, p) === nl.at(o.c, o.p)) return toast('Bu iki pin zaten bağlı'); edit(d => ({ devre: ucDegistir(d.devre, cc, w, yan, { c, p }) })); toast(`Kablo ${c}.${p} pinine takıldı`) }
export function rotate() { const { sel, cc } = get(); const m = new Map<string, any>(); for (const id of sel) { const c = cc.comps.find(c => c.id === id)!; m.set(id, { x: c.x, y: c.y, rot: (c.rot + 90) % 360 }) } if (m.size) move(m) }
export function duplicate() { const { sel, cc } = get(); let last = ''; for (const id of sel) { const c = get().cc.comps.find(c => c.id === id)!, d = cc.defs.get(id)!, n = nextId(get().cc, id.replace(/\d+$/, '')); edit(q => ({ devre: insertDecl(q.devre, compText(n, c.type, c.props, d)), yerlesim: appendLines(q.yerlesim, [`${n} ${c.x + 30},${c.y + d.h + 30}`]) })); last = n } if (last) set({ sel: new Set([last]) }) }
export function setProp(id: string, k: string, v: any) { const { cc } = get(), c = cc.comps.find(c => c.id === id)!, d = cc.defs.get(id)!; edit(q => ({ devre: setLine(q.devre, c.line, compText(id, c.type, { ...c.props, [k]: v }, d)) }), 'prop' + id + k) }
export function rename(id: string, n: string) { n = n.trim(); const { cc, doc } = get(); if (n === id) return; if (!/^[\p{L}_][\p{L}\w-]*$/u.test(n)) return toast('Ad harfle başlamalı ve boşluk içermemeli', true); if (cc.comps.some(c => c.id.toLowerCase() === n.toLowerCase())) return toast(`"${n}" adı kullanılıyor`, true); const re = new RegExp(`(^|[^\\p{L}\\w.-])${id.replace(/[-]/g, '\\-')}(?=$|[^\\p{L}\\w-])`, 'gu'), rp = (s: string) => s.replace(re, `$1${n}`); const kod = { ...doc.kod }; if (kod[id] !== undefined) { kod[n] = kod[id]; delete kod[id] } edit(d => ({ devre: rp(d.devre), yerlesim: rp(d.yerlesim), senaryo: rp(d.senaryo), pcb: rp(d.pcb), sistem: rp(d.sistem), malzeme: rp(d.malzeme), kod })); set({ sel: new Set([n]) }) }
export const tidy = () => { edit(() => ({ yerlesim: '' })); set({ fit: get().fit + 1 }) }
export const setInput = (id: string, k: string, v: any) => { const s = get(), i = { ...s.inputs, [id]: { ...s.inputs[id], [k]: v } }; set({ inputs: i }); s.world?.setInput(id, k, v) }
export const goto = (d: Diag) => { const t = d.src === 'kod' || (d.src === 'sim' && d.line) ? 'kod' : d.src === 'senaryo' ? 'senaryo' : 'devre', mt = d.src === 'sistem' || d.src === 'malzeme' || d.src === 'sekil' ? d.src : null; if (d.src === 'sekil' && d.govde) set({ sekilAd: d.govde, tab: 'sistem' }); const ids = (d.comps ?? []).map(c => c.split('.')[0]).filter(c => get().cc.comps.some(x => x.id === c)); set({ ...(d.line ? { right: t, ...(t === 'devre' ? { metin: mt ?? 'bag' } : {}), goLine: { t: mt ?? t, n: d.line, k: Math.random() } } : {}), ...(ids.length && d.src !== 'kod' ? { sel: new Set(ids), selWire: null } : {}) }) }
// ---- simülasyon
const DN = new Map<string, Don>(); let kalan = new Map<string, any>(), kalanId = 0
const hareketliler = (w: World) => w.cc.comps.map(c => { const d = w.cc.defs.get(c.id)!; return [c.id, d.model ?? d.id] as const }).filter(x => hareketli(x[1]))
const don_ = (id: string) => { let d = DN.get(id); if (!d) DN.set(id, d = { a: 0, w: 0 }); return d }
/** Fan gibi parçalar simülasyon kapanınca bıçak gibi durmaz, savrularak yavaşlar */
function savrul(w: World) {
  const L = hareketliler(w); kalan = new Map(L.map(([id]) => [id, { ang: w.views.get(id)?.ang, don: w.views.get(id)?.don, on: 0 }])); let t = performance.now()
  const kare = (now: number) => { const dt = Math.min(0.05, (now - t) / 1000); t = now; let s = false; for (const [id, tur] of L) if (dinlen(don_(id), kalan.get(id), tur, dt)) s = true; kalanId = s ? requestAnimationFrame(kare) : 0; set({ don: get().don + 1 }) }
  if (L.length) kalanId = requestAnimationFrame(kare)
}
const savrulmaBitir = (sil = false) => { cancelAnimationFrame(kalanId); kalanId = 0; if (sil) { DN.clear(); kalan.clear() } }
export const donuyor = () => kalanId > 0
let raf = 0, arka: Worker | null = null, isciUrl: string | undefined
export function start() {
  const s = get(); stop(); savrulmaBitir(); const bad = s.diags.find(d => d.sev === 'hata' && (d.src === 'kod' || d.src === 'kart' || ['AYNI_AD', 'PARCA_YOK', 'PAKET_GEREKLI', 'SOZDIZIMI', 'PIN_YOK', 'AD_YOK'].includes(d.kod)))
  if (bad) { set({ bottom: 'sorun' }); goto(bad); return toast('Önce kırmızı hataları düzelt: ' + bad.msg, true) } if (!s.cc.comps.length) return toast('Önce devreye parça ekle')
  let w: World; try { w = new World(s.cc, s.doc.kod, JSON.parse(JSON.stringify(s.inputs))) } catch (e: any) { return toast('Simülasyon başlatılamadı: ' + e.message, true) }
  if (w.boards.some(b => b.b.kamera)) void import('./kamera').then(k => { w.kamera = k.kamKare })
  w.ag.mod = s.agMod; w.ag.iste = agIste
  set({ world: w, running: true, paused: false, simDiags: [], bottom: s.bottom === 'sorun' && (w.tel.sim.size || w.tel.bt.size || Object.values(s.doc.kod).some(btKodu)) ? 'tel' : [...s.compiled.keys()].length && s.bottom === 'sorun' && /Serial|print/.test(s.doc.kod[''] ?? '') ? 'seri' : s.bottom }); for (const d of DN.values()) d.o = undefined; const hrk = hareketliler(w); let last = performance.now(), nd = 0, acc = 0, sim = 0, lt = last
  const adim = (now: number) => { const s = get(); if (s.paused) { last = now; return } const dt = Math.min(50, now - last); last = now; const r = w.run(dt * 1000 * s.speed, 13); for (const [id, tur] of hrk) dondur(don_(id), w.views.get(id), tur, dt / 1000, dt ? Math.min(1, r / 1000 / dt) : 1); sim += r; acc += dt; if (now - lt > 500) { set({ rate: acc ? sim / 1000 / acc : 1 }); sim = acc = 0; lt = now } if (w.diags.length !== nd) { nd = w.diags.length; set({ simDiags: [...w.diags] }) } set({ tick: s.tick + 1 }) }
  let cizim = last; const loop = (now: number) => { raf = requestAnimationFrame(loop); cizim = performance.now(); adim(now) }
  raf = requestAnimationFrame(loop)
  // Pencere arkadayken çizim döngüsü durur. Kartın sayfası tarayıcıda açıksa adımları bir işçi zamanlayıcısı sürdürür.
  arka = new Worker(isciUrl ??= URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),40)'], { type: 'text/javascript' }))); arka.onmessage = () => { const now = performance.now(); if (now - cizim > 100 && tarayiciKullaniyor()) adim(now) }
}
export function stop() { cancelAnimationFrame(raf); arka?.terminate(); arka = null; if (get().world) { const w = get().world!; w.onSample = null; savrul(w); set({ world: null, running: false, paused: false, tick: 0 }) } }
/** Dil değişince arayüz baştan çizilir; belge, geri alma geçmişi ve simülasyon durur */
export async function dilSec(d: Dil) {
  try { await dilUygula(d) } catch { return toast('İngilizce sözlük yüklenemedi', true) }
  localStorage.setItem('devrelab:dil', d); const s = get(), bos = !s.doc.devre.trim() && ['Yeni Proje', 'New Project'].includes(s.doc.baslik); set({ dil: d, toast: null, ...(bos ? { doc: { ...s.doc, baslik: cev('Yeni Proje') } } : {}) }); save()
}
export const setAg = (m: Ag['mod']) => { const w = get().world; if (w) w.ag.mod = m; set({ agMod: m }) }
export const pause = () => set({ paused: !get().paused })
export const viewOf = (id: string) => get().world?.views.get(id) ?? kalan.get(id) ?? {}
export { get as getS, set as setS, appendLines }
