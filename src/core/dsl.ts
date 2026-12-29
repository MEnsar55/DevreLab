import { modelKur, parseBoard } from './boards'
import { parseVal } from './parts'
import { isPython } from './mcu/dil'
import { blocks, norm, registry, type Registry } from './registry'
import { dil, t } from './ceviri'
import { BLOK, blokEn, sozEn, sozTr, tipEn } from './ingilizce'
import type { KabloYolu } from './router'
import type { Circuit, Comp, Diag, End, PartDef, PinDef, Wire } from './types'

export const WIRE_COLORS: Record<string, string> = { kirmizi: '#e5383b', siyah: '#2b2d31', mavi: '#2f7de1', yesil: '#2a9d4a', sari: '#e9b91a', turuncu: '#f3722c', mor: '#8b5cf6', beyaz: '#d9dce1', gri: '#868e96', kahverengi: '#8d5524', pembe: '#ec4899', camgobegi: '#12a5b8' }
const colorName = (s: string) => sozTr(norm(s))
export function lev(a: string, b: string) { const d = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t } } return d[b.length] }
export function suggest(x: string, opts: Iterable<string>) { let best = '', bd = Math.max(2, Math.ceil(x.length / 3)) + 1; for (const o of opts) { const d = lev(norm(x), norm(o)); if (d < bd) { bd = d; best = o } } return best }

export function findPin(def: PartDef, name: string): PinDef | undefined {
  if (def.id === 'breadboard') name = name.replace(/^top(?=[+-])/i, 'ust').replace(/^bottom(?=[+-])/i, 'alt')
  const u = name.toUpperCase()
  return def.pins.find(p => p.n.toUpperCase() === u) ?? def.pins.find(p => p.a?.some(a => a.toUpperCase() === u))
}
/** Aynı iç gruba bağlı pinler (ör. tüm GND'ler). Ad gruba aitse en yakın pin yerleşimde seçilir. */
export function pinGroup(def: PartDef, p: PinDef) { return p.g ? def.pins.filter(q => q.g === p.g) : [p] }

/** Bağlantı işareti: tek tuşla yazılan ">" (eski "->", "=>" ve "→" de geçerli). Tırnak içindeki metin sayılmaz. */
const BAG = /\s*(?:-+>|=>|→|>)\s*/
export const baglantiMi = (s: string) => BAG.test(s.replace(/"[^"]*"/g, ''))
/** Serbest metinde devre bağlantısı var mı? (Markdown alıntısı ve HTML etiketi sayılmaz) */
export const baglantiVar = (t: string) => /->|→|^[ \t]*[\p{L}_][\p{L}\w-]*(?:\.\S+)?[ \t]*>[ \t]*[\p{L}_[]/mu.test(t)
const ID = /^[\p{L}_][\p{L}\w-]*$/u
export function parseCircuit(src: string, reg: Registry = registry, customs: PartDef[] = []): Circuit {
  const comps: Comp[] = [], wires: Wire[] = [], diags: Diag[] = [], byId = new Map<string, Comp>(), defs = new Map<string, PartDef>()
  const cust = new Map<string, PartDef>(); for (const c of customs) for (const a of c.board ? [c.id, ...c.alias] : c.alias) cust.set(norm(a), c)
  const err = (line: number, kod: string, msg: string, coz?: string, neden?: string) => { diags.push({ sev: 'hata', kod, msg, coz, neden, line, src: 'devre' }) }
  const lines = src.split('\n').map(l => l.replace(/(^|\s)(#(?![0-9a-fA-F]{6}\s*$)|\/\/).*$/, '').trim())
  const later: [number, string][] = []
  lines.forEach((s, i) => {
    const ln = i + 1; if (!s) return
    const m = s.match(/^([\p{L}_][\p{L}\w-]*)\s*(?:=|:=)\s*(\S+)\s*(.*)$/u)
    if (!m || baglantiMi(s)) { later.push([ln, s]); return }
    const [, id, type, rest] = m
    if (byId.has(norm(id))) return err(ln, 'AYNI_AD', `"${id}" adı zaten kullanılmış (satır ${byId.get(norm(id))!.line}).`, 'Her parçaya farklı bir ad ver.')
    const def = cust.get(norm(type)) ?? reg.get(type)
    if (!def) {
      const pk = reg.whichPack(type)
      if (pk) diags.push({ sev: 'hata', kod: 'PAKET_GEREKLI', msg: `"${type}" için "${pk.ad}" paketi kurulu değil.`, coz: `Paketler bölümünden "${pk.ad}" paketini kur (${Math.ceil(pk.boyut / 1024)} KB).`, line: ln, src: 'devre' })
      else { const g = suggest(type, [...cust.keys(), ...reg.names()]); err(ln, 'PARCA_YOK', `"${type}" adında bir parça yok.`, g ? `Bunu mu demek istedin: ${g}` : 'Parça listesinden bak ya da ```kart / ```parca bloğuyla kendin tanımla.') }
      return
    }
    const c: Comp = { id, type: def.id, props: {}, line: ln, x: 0, y: 0, rot: 0, placed: false }
    for (const [k, p] of Object.entries(def.props)) c.props[k] = p.def
    { const mo = def.props.model?.sec?.find(s => norm(s) === norm(type)); if (mo) c.props.model = mo }
    for (const tok of rest.match(/[\p{L}\w]+\s*=\s*"[^"]*"|[\p{L}\w]+\s*=\s*\S+|"[^"]*"|[^\s,]+/gu) || []) applyProp(c, def, tok, ln)
    comps.push(c); byId.set(norm(id), c); defs.set(c.id, def)
  })
  function applyProp(c: Comp, def: PartDef, tok: string, ln: number) {
    const m = tok.match(/^([\p{L}\w]+)\s*=\s*"?([^"]*)"?$/u); const P = Object.entries(def.props)
    const set = (k: string, v: string) => {
      const p = def.props[k]
      if (p.tip === 'sayi') { const n = parseVal(v); if (n === null) return err(ln, 'DEGER', `"${v}" geçerli bir değer değil (${p.ad}).`, 'Örnekler: 220, 4k7, 10k, 100nF, 9V'); if (n <= 0 && k !== 'ofset') return err(ln, 'DEGER', `${p.ad} sıfırdan büyük olmalı.`); c.props[k] = n }
      else if (p.tip === 'bool') c.props[k] = !/^(hayir|hayır|yok|false|0|no)$/i.test(v)
      else if (p.tip === 'secim') { const o = p.sec!.find(s => norm(s) === colorName(v)); if (!o) return err(ln, 'DEGER', `${p.ad} için "${v}" seçilemez.`, 'Seçenekler: ' + p.sec!.join(', ')); c.props[k] = o }
      else c.props[k] = v
    }
    if (m) { const k = P.find(([k]) => norm(k) === norm(m[1]) || k === sozTr(norm(m[1]))); return k ? set(k[0], m[2]) : err(ln, 'OZELLIK', `"${def.ad}" parçasının "${m[1]}" özelliği yok.`, P.length ? 'Özellikler: ' + P.map(x => x[0]).join(', ') : 'Bu parçanın ayarı yok.') }
    const t = tok.replace(/"/g, ''); const cn = colorName(t)
    const sel = P.find(([, p]) => p.tip === 'secim' && p.sec!.some(s => norm(s) === cn)); if (sel) return set(sel[0], t)
    if (parseVal(t) !== null) { const bm = t.match(/(ohm|Ω|F|H|V|A|W|Hz)$/i)?.[1], bn = bm && P.find(([, p]) => p.tip === 'sayi' && p.birim?.toLowerCase() === bm.toLowerCase().replace('ohm', 'ω')); if (bn) return set(bn[0], t); const n = P.find(([, p]) => p.tip === 'sayi'); if (n) return set(n[0], t) }
    err(ln, 'OZELLIK', `"${t}" anlaşılamadı (${def.ad}).`, P.length ? 'Özellikler: ' + P.map(([k, p]) => k + (p.sec ? '=' + p.sec.join('|') : '')).join(', ') : 'Bu parçanın ayarı yok.')
  }
  const end = (s: string, ln: number): End | null => {
    const i = s.indexOf('.'); const cid = i < 0 ? s : s.slice(0, i), pn = i < 0 ? '' : s.slice(i + 1).trim()
    const c = byId.get(norm(cid.trim()))
    if (!c) { if (!ID.test(cid.trim())) { err(ln, 'SOZDIZIMI', `"${s}" anlaşılamadı.`, 'Biçim: parça.pin > parça.pin'); return null } const g = suggest(cid, comps.map(c => c.id)); if (!diags.some(d => d.line && lines[d.line - 1].startsWith(cid + ' ') && d.sev === 'hata')) err(ln, 'AD_YOK', `"${cid}" adında bir parça tanımlanmamış.`, g ? `Bunu mu demek istedin: ${g}` : `Önce tanımla: ${cid} = led`); return null }
    const def = defs.get(c.id)!
    if (!pn) return { c: c.id, p: '' }
    const p = findPin(def, pn)
    if (!p) { const vis = def.id === 'breadboard' ? ['a1', 'j30', 'ust+', 'ust-', 'alt+', 'alt-'] : def.pins.map(p => p.n); const g = suggest(pn, def.pins.flatMap(p => [p.n, ...(p.a || [])])); err(ln, 'PIN_YOK', `${c.id} (${def.ad}) üzerinde "${pn}" pini yok.`, (g ? `Bunu mu demek istedin: ${g}. ` : '') + 'Pinler: ' + vis.join(', ')); return null }
    return { c: c.id, p: p.n, fixed: !p.g || p.t === 'io' || norm(pn) !== norm(p.g) && p.n.toUpperCase() === pn.toUpperCase() && p.n.includes('.') || (def.id === 'breadboard' && /\d$/.test(pn)) }
  }
  const seen = new Set<string>()
  const conn = (a: End, b: End, ln: number, color?: string) => {
    if (a.c === b.c && a.p === b.p) return
    const k = [a.c + '.' + a.p, b.c + '.' + b.p].sort().join('|')
    if (seen.has(k) && a.fixed && b.fixed) { diags.push({ sev: 'bilgi', kod: 'TEKRAR', msg: `${a.c}.${a.p} ile ${b.c}.${b.p} zaten bağlı.`, line: ln, src: 'devre' }); return }
    seen.add(k); wires.push({ a, b, color, line: ln })
  }
  for (const [ln, s0] of later) {
    let s = s0, m
    if ((m = s.match(/^(\S+)\s*(?:@|takılı|takili)\s*([^\s.]+)\.(\S+?)(?:\s+(\d+)°?)?$/u)) && !baglantiMi(s)) {
      const c = byId.get(norm(m[1])), h = end(m[2] + '.' + m[3], ln); if (!c) err(ln, 'AD_YOK', `"${m[1]}" tanımlanmamış.`); else if (h) { c.plug = { c: h.c, p: h.p }; if (m[4]) c.rot = (((Math.round(+m[4] / 90) * 90) % 360) as any) } continue
    }
    if ((m = s.match(/^(?:net|hat)\s+([\p{L}\w+]+)?\s*:\s*(.+)$/iu))) { const es = m[2].split(/[,\s]+/).filter(Boolean).map(x => end(x, ln)).filter((e): e is End => !!e); if (es.some(e => !e.p)) { err(ln, 'SOZDIZIMI', 'net satırında her uç parça.pin biçiminde olmalı.'); continue } for (let i = 1; i < es.length; i++) conn(es[i - 1], es[i], ln); continue }
    if (!baglantiMi(s)) { err(ln, 'SOZDIZIMI', `Satır anlaşılamadı: "${s}"`, 'Tanım: led1 = led kirmizi   |   Bağlantı: uno.13 > led1.+   |   Hat: net SDA: uno.A4, lcd.SDA'); continue }
    let color: string | undefined
    if ((m = s.match(/\s+:\s*([\p{L}]+|#[0-9a-f]{6})\s*$/iu))) { const cn = m[1].startsWith('#') ? m[1] : WIRE_COLORS[colorName(m[1])]; if (!cn) err(ln, 'DEGER', `Kablo rengi "${m[1]}" yok.`, 'Renkler: ' + Object.keys(WIRE_COLORS).join(', ')); color = cn; s = s.slice(0, m.index) }
    const segs = s.split(BAG)
    if (segs.some(x => !x)) { err(ln, 'SOZDIZIMI', 'Bağlantının bir tarafı boş.', 'Biçim: uno.13 > r1 > led1 > uno.GND'); continue }
    // {a,b} yolları ve [x, y] listeleri
    const ex = segs.map(g => {
      let q; if ((q = g.match(/^\[(.*)\]$/))) return { kind: 'liste', it: q[1].split(/[,\s]+/).filter(Boolean) }
      if ((q = g.match(/^(.*?)\{(.*)\}(.*)$/))) { const [, a, b, c] = q; const it: string[] = []; for (const t of b.split(/[,\s]+/).filter(Boolean)) { const r = t.match(/^([^\d.]*)(\d+)\.\.([^\d.]*)(\d+)$/); if (r) { const A = +r[2], B = +r[4]; if (Math.abs(A - B) > 128) continue; for (let i = A; A <= B ? i <= B : i >= B; i += A <= B ? 1 : -1) it.push(a + r[1] + i + c) } else it.push(a + t + c) } return { kind: 'yol', it } }
      return { kind: 'tek', it: [g] }
    })
    for (let i = 0; i + 1 < ex.length; i++) {
      const A = ex[i], B = ex[i + 1], ea = A.it.map(x => out(x, ln)), eb = B.it.map(x => inn(x, ln))
      if (A.it.length > 1 && B.it.length > 1) { if (A.it.length !== B.it.length) { err(ln, 'YOL_BOYU', `Sol tarafta ${A.it.length}, sağ tarafta ${B.it.length} uç var.`, 'Toplu bağlantıda iki tarafın sayısı eşit olmalı.'); continue } ea.forEach((a, k) => a && eb[k] && conn(a, eb[k]!, ln, color)) }
      else for (const a of ea) for (const b of eb) if (a && b) conn(a, b, ln, color)
    }
  }
  function via(s: string, ln: number, side: 0 | 1): End | null {
    const e = end(s, ln); if (!e) return null
    const d = defs.get(e.c)!
    if (e.p) return e
    if (!d.thru) { err(ln, 'PIN_GEREKLI', `${e.c} (${d.ad}) için pin belirtmelisin.`, `Örnek: ${e.c}.${d.pins[0].n}  |  Pinler: ${d.pins.slice(0, 30).map(p => p.n).join(', ')}`); return null }
    return { c: e.c, p: d.thru[side], fixed: true }
  }
  function out(s: string, ln: number) { return via(s, ln, 1) }
  function inn(s: string, ln: number) { return via(s, ln, 0) }
  // Zincirin başındaki yalın parça (r1 > led1) çıkış ucundan, sonundaki giriş ucundan bağlanır.
  return { comps, wires, diags, defs }
}

/** Proje dosyası: insan ve yapay zekânın okuyabildiği tek bir .md */
export interface Doc { devre: string; kod: Record<string, string>; kartlar: string[]; yerlesim: string; senaryo: string; baslik: string; aciklama: string; pcb: string; /** 3B yerleşim */ sistem: string; /** Projede çizilen gövdeler: ad ve satırlar */ sekil: Record<string, string>; /** Satın alma seçimleri */ malzeme: string; /** Tanınmayan bloklar: ilk satır blok başlığı, gerisi içeriği. Aynen geri yazılır */ diger: string[]; /** Açık belgenin kimliği: geri almada da doğru dosyaya kaydedilsin diye belgeyle taşınır */ no?: number }
export const emptyDoc = (): Doc => ({ devre: '', kod: { '': '' }, kartlar: [], yerlesim: '', senaryo: '', baslik: t('Yeni Proje'), aciklama: '', pcb: '', sistem: '', sekil: {}, malzeme: '', diger: [] })
export function parseDoc(md: string): { doc: Doc; diags: Diag[] } {
  md = md.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
  const doc = emptyDoc(), diags: Diag[] = [], bs = blocks(md); doc.kod = {}
  const strip = (s: string) => s.replace(/\n+$/, '')
  for (const b of bs) {
    const body = strip(b.body); b.lang = BLOK[b.lang] ?? b.lang
    if (b.lang === 'devre') doc.devre += (doc.devre ? '\n' : '') + body
    else if (['cpp', 'c++', 'ino', 'arduino', 'kod', 'c', 'python', 'py', 'micropython'].includes(b.lang)) { const t = b.info.split(/\s+/)[1] || ''; if (doc.kod[t]) { doc.diger.push(b.info + '\n' + b.body); diags.push({ sev: 'uyari', kod: 'COK_KOD', msg: 'Aynı kart için birden fazla kod bloğu var; ilki kullanıldı.', coz: 'Birden çok kart varsa bloğu şöyle başlat: ```cpp kartadi', src: 'kod' }) } else doc.kod[t] = body }
    else if (b.lang === 'kart' || b.lang === 'parca') doc.kartlar.push(b.lang + '\n' + body)
    else if (b.lang === 'yerlesim') doc.yerlesim = body
    else if (b.lang === 'senaryo') doc.senaryo += (doc.senaryo ? '\n' : '') + body
    else if (b.lang === 'pcb') doc.pcb = body
    else if (b.lang === 'sistem') doc.sistem += (doc.sistem ? '\n' : '') + body
    else if (b.lang === 'sekil') { const k = b.info.trim().split(/\s+/)[1] || 'govde'; if (doc.sekil[k] !== undefined) { doc.diger.push(b.info + '\n' + b.body); diags.push({ sev: 'uyari', kod: 'COK_SEKIL', msg: `"${k}" şekli iki kez yazılmış; ilki kullanıldı.`, coz: 'Her şekle ayrı ad ver: ```sekil kapak', src: 'sekil', govde: k }) } else doc.sekil[k] = body }
    else if (b.lang === 'malzeme') doc.malzeme += (doc.malzeme ? '\n' : '') + body
    else doc.diger.push(b.info + '\n' + b.body)
  }
  // çizilen her gövde sahnede de görünür
  for (const k of Object.keys(doc.sekil)) if (!new RegExp(`^\\s*(?:govde|gövde|body)\\s+${k}(?=\\s|$)|\\s(?:sekil|şekil|shape)=${k}(?=\\s|$)`, 'imu').test(doc.sistem) && !Object.entries(doc.sekil).some(([a, s]) => a !== k && new RegExp(`^\\s*(?:[-+&]\\s*)?(?:sekil|shape)\\s+"?${k}"?(?=\\s|$)`, 'im').test(s))) doc.sistem += (doc.sistem ? '\n' : '') + `${dil.en ? 'body' : 'govde'} ${k}`
  const open = (md.match(/^```/gm) || []).length; if (open % 2) diags.push({ sev: 'hata', kod: 'BLOK', msg: 'Kapatılmamış bir ``` bloğu var.', coz: 'Her bloğu tek başına ``` satırıyla kapat.', src: 'devre' })
  if (!bs.some(b => b.lang === 'devre')) {
    if (!bs.length && (baglantiVar(md) || /^\s*[\w-]+\s*=/m.test(md))) doc.devre = md.trim()
    else if (md.trim()) diags.push({ sev: 'uyari', kod: 'BLOK', msg: 'Dosyada ```devre bloğu bulunamadı.', src: 'devre' })
  }
  doc.baslik = md.match(/^#\s+(.+)$/m)?.[1].trim() || t('Adsız Proje')
  let txt = md; for (const b of [...bs].reverse()) txt = txt.slice(0, b.index) + txt.slice(b.index + b.len)
  doc.aciklama = (bs.length ? txt : '').replace(/^#\s+.+$/m, '').replace(/^## (Devre|Kod|Özel kartlar|Senaryo|Yerleşim|Sistem|Gövdeler|Malzeme|Circuit|Code|Custom boards|Test|Layout|System|Bodies|Materials)\s*$/gm, '').replace(/\n{3,}/g, '\n\n').trim()
  if (!Object.keys(doc.kod).length) doc.kod[''] = ''
  return { doc, diags }
}
export function writeDoc(d: Doc): string {
  const B = (s: string) => dil.en ? s.replace(/^\S+/, blokEn) : s, H = (s: string) => `## ${t(s)}\n\n`, f = (l: string, b: string) => '```' + B(l) + '\n' + b.replace(/\n+$/, '') + '\n```\n'
  let o = `# ${d.baslik}\n\n` + (d.aciklama ? d.aciklama + '\n\n' : '')
  if (d.kartlar.length) o += H('Özel kartlar') + d.kartlar.map(k => { const i = k.indexOf('\n'); return f(k.slice(0, i), k.slice(i + 1)) }).join('\n') + '\n'
  o += H('Devre') + f('devre', d.devre)
  for (const [k, v] of Object.entries(d.kod)) if (v.trim()) o += '\n' + H('Kod') + f((isPython(v) ? 'python' : 'cpp') + (k ? ' ' + k : ''), v)
  if (d.senaryo.trim()) o += '\n' + H('Senaryo') + f('senaryo', d.senaryo)
  if (d.yerlesim.trim() || d.pcb.trim()) o += '\n' + H('Yerleşim') + (d.yerlesim.trim() ? f('yerlesim', d.yerlesim) : '') + (d.pcb.trim() ? f('pcb', d.pcb) : '')
  if (d.sistem.trim()) o += '\n' + H('Sistem') + f('sistem', d.sistem)
  if (Object.keys(d.sekil).length) o += '\n' + H('Gövdeler') + Object.entries(d.sekil).map(([k, v]) => f('sekil ' + k, v)).join('\n')
  if (d.malzeme.trim()) o += '\n' + H('Malzeme') + f('malzeme', d.malzeme)
  for (const k of d.diger) { const i = k.indexOf('\n'); o += '\n```' + k.slice(0, i) + '\n' + k.slice(i + 1) + '```\n' }
  return o
}
/** Projede yazılan parçanın iç kimliği. Aynı adlı hazır parçanın modeli, ölçüsü, çizimi ve akımı ona hiç uygulanmaz; uygulamaya sonradan eklenen parçalar eski projeleri bozamaz. */
export const OZEL = 'ozel:'
/** Kullanıcının yazdığı ad */
export const ozelAd = (id: string) => id.startsWith(OZEL) ? id.slice(OZEL.length) : id
export function parseCustoms(d: Doc, diags: Diag[] = []): PartDef[] { return d.kartlar.map(k => { const i = k.indexOf('\n'); const p = parseBoard(k.slice(i + 1), k.slice(0, i) as any, diags); if (p) { modelKur(p, id => registry.get(id)); p.custom = true; if (!p.board) { p.alias = [p.id, ...p.alias.filter(a => a !== p.id)]; p.id = OZEL + p.id } } return p }).filter((x): x is PartDef => !!x) }
export function parsePlacement(s: string, comps: Comp[]) { const m = new Map(comps.map(c => [c.id, c])); for (const l of s.split('\n')) { const q = l.trim().match(/^(\S+)\s+(-?\d+)[,\s]\s*(-?\d+)(?:\s+(\d+))?$/); const c = q && m.get(q[1]); if (c) { c.x = Math.round(+q![2] / 10) * 10; c.y = Math.round(+q![3] / 10) * 10; if (q![4]) c.rot = ((+q![4] % 360) as any); c.placed = true } } }
export const writePlacement = (cs: Comp[]) => cs.filter(c => c.placed && !c.plug).map(c => `${c.id} ${c.x},${c.y}${c.rot ? ' ' + c.rot : ''}`).join('\n')

/** Elle çekilen kablo yolları, yerleşim bloğunda: kablo uno.D13 r1.1 270,50 270,120 */
export function parseKablolar(s: string, cc: Circuit): Map<Wire, KabloYolu> {
  const m = new Map<Wire, KabloYolu>(); for (const l of s.split('\n')) { const q = l.trim().match(/^(?:kablo|cable)\s+([^\s.]+)\.(\S+)\s+([^\s.]+)\.(\S+)((?:\s+-?\d+,-?\d+)+)$/i); if (!q) continue
    const pts = q[5].trim().split(/\s+/).map(x => x.split(',').map(v => Math.round(+v / 10) * 10) as [number, number]), uy = (e: End, c: string, p: string) => { if (e.c !== c) return false; const d = cc.defs.get(c)!, x = findPin(d, p); return !!x && (e.fixed ? x.n === e.p : pinGroup(d, findPin(d, e.p)!).includes(x)) }
    for (const w of cc.wires) { if (m.has(w)) continue; if (uy(w.a, q[1], q[2]) && uy(w.b, q[3], q[4])) { m.set(w, { a: q[2], b: q[4], pts }); break } if (uy(w.b, q[1], q[2]) && uy(w.a, q[3], q[4])) { m.set(w, { a: q[4], b: q[2], pts: pts.reverse() }); break } } }
  return m
}
export const writeKablolar = (m: Map<Wire, KabloYolu>) => [...m].map(([w, k]) => `${dil.en ? 'cable' : 'kablo'} ${w.a.c}.${k.a} ${w.b.c}.${k.b} ${k.pts.map(p => p.join(',')).join(' ')}`).join('\n')
/** Kablonun bir ucunu başka pine takar; satırdaki öteki bağlantılar korunur */
export function ucDegistir(src: string, c: Circuit, w: Wire, yan: 'a' | 'b', yeni: End): string { const L = src.split('\n'); L.splice(w.line - 1, 1, ...c.wires.filter(q => q.line === w.line).map(q => wireText(q === w ? { ...q, [yan]: yeni } : q))); return L.join('\n') }

// ---- Metin tabanlı düzenleme: arayüzdeki her işlem DSL metnine dönüşür (geri alma = metin geçmişi)
const yazSoz = (s: any) => dil.en && typeof s === 'string' ? sozEn(s) : s
export const tipYaz = (id: string) => id.startsWith(OZEL) ? ozelAd(id) : dil.en ? tipEn(id) : id
export const wireText = (w: Wire) => `${w.a.c}.${w.a.p} > ${w.b.c}.${w.b.p}` + (w.color ? ' : ' + yazSoz(Object.entries(WIRE_COLORS).find(([, v]) => v === w.color)?.[0] ?? w.color) : '')
export function removeFrom(src: string, c: Circuit, ids: Set<string>, ws: Set<Wire>): string {
  const L = src.split('\n'), repl = new Map<number, string[]>()
  for (const x of c.comps) if (ids.has(x.id)) repl.set(x.line, [])
  const dead = new Set(c.wires.filter(w => ws.has(w) || ids.has(w.a.c) || ids.has(w.b.c)).map(w => w.line))
  for (const ln of dead) repl.set(ln, c.wires.filter(w => w.line === ln && !ws.has(w) && !ids.has(w.a.c) && !ids.has(w.b.c)).map(wireText))
  L.forEach((s, i) => { const m = s.match(/^\s*(\S+)\s*(@|takılı|takili)\s*([^.\s]+)\./); if (m && (ids.has(m[1]) || ids.has(m[3]))) repl.set(i + 1, []) })
  return L.flatMap((s, i) => repl.get(i + 1) ?? [s]).join('\n')
}
export function compText(id: string, type: string, props: Record<string, any>, def: PartDef) {
  const o = [id, '=', tipYaz(type)]; for (const [k, p] of Object.entries(def.props)) { const v = props[k]; if (v === undefined || v === p.def) continue; o.push(p.tip === 'secim' && ['renk'].includes(k) ? yazSoz(v) : `${yazSoz(k)}=${p.tip === 'sayi' ? valText(v) : p.tip === 'bool' ? yazSoz(v ? 'evet' : 'hayir') : p.tip === 'secim' ? yazSoz(v) : v}`) } return o.join(' ')
}
const valText = (v: number) => { for (const [m, s] of [[1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'u'], [1e-9, 'n'], [1e-12, 'p']] as [number, string][]) if (Math.abs(v) >= m * 0.9999) return +(v / m).toPrecision(6) + s; return String(v) }
export const appendLines = (src: string, ls: string[]) => (src.trimEnd() ? src.trimEnd() + '\n' : '') + ls.join('\n')
export const setLine = (src: string, line: number, s: string) => { const L = src.split('\n'); L[line - 1] = s; return L.join('\n') }
