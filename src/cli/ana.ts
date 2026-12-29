/** DevreLab komut satırı: arayüz olmadan denetle, çalıştır, PCB ve malzeme çıkar. */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { dil, sozlukYukle, t } from '../core/ceviri'
import { parseCircuit, parseCustoms, parseDoc, parsePlacement, type Doc } from '../core/dsl'
import { erc } from '../core/erc'
import { fizikOf } from '../core/fizik'
import { applyPlugs } from '../core/geom'
import { gucHesapla, type Guc } from '../core/guc'
import { tipEn } from '../core/ingilizce'
import { autoLayout } from '../core/layout'
import { malzemeCsv, malzemeListesi } from '../core/malzeme'
import { derle } from '../core/mcu/derle'
import type { Compiled } from '../core/mcu/codegen'
import { u8 } from '../core/mcu/runtime'
import { buildNets, type Netlist } from '../core/netlist'
import { duzelt } from '../core/pcb/duzelt'
import { uretimDenetle, uretimPaketi } from '../core/pcb/uretim'
import { kartGlb, kartStl } from '../core/pcb/kart3b'
import { enIyiKart, footprints, kartKur, parsePcb, writePcb, type Pcb } from '../core/pcb/pcb'
import { rehber } from '../core/rehber'
import { rehberEn } from '../core/rehber.en'
import { norm, registry } from '../core/registry'
import { runSenaryo } from '../core/senaryo'
import { World } from '../core/sim/world'
import { sinir, stlYaz } from '../core/sistem/ag3'
import { govdeAc, okuyucu } from '../core/sistem/stepoku'
import { katiYap, sekilDosyalari, sekilOzu, type Kati } from '../core/sistem/kati'
import { ucmf } from '../core/sistem/ucmf'
import { stepHazirla } from '../core/sistem/stepver'
import { Agac, cisimler, sistemDenetle, type Denetim } from '../core/sistem/carpisma'
import { kabloDuvar, kablolariBul, kesimListesi } from '../core/sistem/kablo'
import { acikCsv, acikListesi, nesneYap } from '../core/sistem/tarama'
import { govdePozlari, sistemCoz, yerPozu, type Sistem } from '../core/sistem/sistem'
import type { Circuit, Diag } from '../core/types'
import { goruntu } from './goruntu'

const SURUM = '__SURUM__', ev = path.dirname(fileURLToPath(import.meta.url)), YARDIM = `DevreLab ${SURUM} komut satırı

Kullanım: devrelab <komut> proje.md [seçenekler]

  denetle   proje.md           Devreyi, kodu, güç hatlarını ve sistem yerleşimini denetler
  calistir  proje.md           Senaryoyu koşar; senaryo yoksa --sure kadar çalıştırır
  pcb       proje.md           Kartı kurar; Gerber, delik, malzeme listesi, GLB ve STL yazar
  malzeme   proje.md           Satın alma listesi ve toplam
  guc       proje.md           Her besleme hattının akımı, sınırı, payı ve pil süresi
  sistem    proje.md           3B yerleşim, çarpışma, kablo boyları
  sekil     proje.md           Çizilen gövdeleri kurar; --cikti ile her biri için STL ve 3MF yazar
  goruntu   proje.md           Resim çeker (Chrome ya da Edge gerekir)
  parcalar  [--ara vana]       Parça ve kart listesi, pin adlarıyla
  rehber                       Devre dilini ve dosya biçimini anlatan rehberi yazar

Seçenekler
  --json             Sonucu JSON olarak yazar
  --cikti <yol>      Dosyaların yazılacağı klasör (sistem: kablolar.csv, aciklar.csv); goruntu için resim dosyası
  --ara <söz>        parcalar: yalnız uyanlar · pcb: denenecek yerleşim sayısı
  --sure <ms>        calistir: senaryo yoksa çalışma süresi (varsayılan 2000)
  --gorunum <ad>     goruntu: devre, sema, tahta (breadboard), pcb, 3b ya da sistem
  --boyut <GxY>      goruntu: resim boyu, örneğin 1920x1080
  --aci <yön>        goruntu: 3b ve sistem için on, arka, sol, sag, ust ya da dönüş,yükseklik (45,30)
  --yerlestir        pcb: bulunan yerleşimi proje dosyasının pcb bloğuna yazar
  --duzelt           pcb: üretim denetiminin önerdiği düzeltmeleri proje dosyasına yazar
  --en               İngilizce çıktı

Çıkış kodu: 0 sorunsuz · 1 hata ya da başarısız senaryo · 2 yanlış kullanım
Başlangıç: önce "devrelab rehber" çıktısını oku, proje.md yaz, sonra denetle ve calistir.`
class Kul extends Error { }
const D2 = (d: Diag) => ({ onem: d.sev, kod: d.kod, ileti: t(d.msg), ...(d.neden ? { neden: t(d.neden) } : {}), ...(d.coz ? { cozum: t(d.coz) } : {}), ...(d.line ? { satir: d.line } : {}), kaynak: d.src, ...(d.comps?.length ? { parcalar: d.comps } : {}) })
const bul = (...a: string[]) => a.map(x => path.join(ev, x)).find(existsSync)
function paketler() { const k = bul('paketler', '../public/paketler'); if (!k) throw Error('Kart paketleri bulunamadı.'); for (const f of readdirSync(k)) if (f.endsWith('.md')) registry.install(f.slice(0, -3), readFileSync(path.join(k, f), 'utf8')) }
interface Proje { doc: Doc; cc: Circuit; nl: Netlist; guc: Guc; kodlar: Map<string, Compiled>; diags: Diag[]; yol: string }
function ac(yol?: string): Proje {
  if (!yol) throw new Kul('Proje dosyası yazılmamış.'); if (!existsSync(yol)) throw new Kul(`Dosya bulunamadı: ${yol}`)
  const { doc, diags } = parseDoc(readFileSync(yol, 'utf8')), cu = parseCustoms(doc, diags), cc = parseCircuit(doc.devre, registry, cu); diags.push(...cc.diags); parsePlacement(doc.yerlesim, cc.comps); applyPlugs(cc); if (cc.comps.some(c => !c.placed)) autoLayout(cc)
  const nl = buildNets(cc), kodlar = new Map<string, Compiled>(); cc.comps.filter(c => cc.defs.get(c.id)!.board).forEach((b, i) => { const k = doc.kod[b.id] ?? (i ? '' : doc.kod['']); if (k?.trim()) { const c = derle(k, cc.defs.get(b.id)!.board!); kodlar.set(b.id, c); diags.push(...c.diags.map(d => ({ ...d, comps: [b.id] }))) } })
  diags.push(...erc(cc, nl, kodlar)); return { doc, cc, nl, guc: gucHesapla(cc, nl), kodlar, diags, yol }
}
// STEP okuyucusu tek dosyaya gömülmez: paketlenmiş programda yanında durur
okuyucu.yukle = async () => { const r = createRequire(import.meta.url), y = bul('occt-import-js.cjs'); return y ? r(y) : r('occt-import-js') }; { const a = bul('arayuz/assets'), w = a && readdirSync(a).find(x => /^occt-import-js.*\.wasm$/.test(x)); okuyucu.wasm = bul('occt-import-js.wasm') ?? (w ? path.join(a, w) : undefined) }
const hatali = (D: Diag[]) => D.some(d => d.sev === 'hata')
const kart = (p: Proje, ara = 0): Pcb => { const F = footprints(p.cc, p.nl), m = parsePcb(p.doc.pcb), b = kartKur(F, p.nl, m, p.cc); return ara && !m.elle && !m.pos.size ? enIyiKart(F, p.nl, m, p.cc, ara, 45000, b) : b }
const kurulan = new Map<string, Promise<Kati>>()
/** Projede çizilen gövdeyi kurar; STL kullanan satırların dosyası projenin yanından okunur */
const sekilKur = (p: Proje, ad: string, sade?: number) => { const oz = p.yol + (sade ?? '') + sekilOzu(ad, p.doc.sekil); let k = kurulan.get(oz); if (!k) { const dosya: Record<string, ArrayBuffer> = {}; for (const y of sekilDosyalari(ad, p.doc.sekil)) { const f = path.resolve(path.dirname(p.yol), y); if (existsSync(f)) { const b = readFileSync(f); dosya[y] = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer } } k = katiYap(ad, { metin: p.doc.sekil, dosya, sade }, bul('manifold.wasm')); kurulan.set(oz, k) } return k }
const boyut = (k: Kati) => k.s.b.map((v, i) => +(v - k.s.a[i]).toFixed(2))
async function sistem(p: Proje) {
  const S = sistemCoz(p.doc.sistem, p.cc, Object.keys(p.doc.sekil)), aglar = new Map<string, Agac>(), diags: Diag[] = [...S.diags], govdeler: any[] = []; for (const g of S.govdeler) { if (g.sekil) { const k = p.doc.sekil[g.sekil] === undefined ? null : await sekilKur(p, g.sekil), iyi = !!k?.tri.length && !hatali(k.diags); if (k) diags.push(...k.diags.filter(d => !diags.includes(d))); if (iyi) aglar.set(g.ad, new Agac(k!.tri)); govdeler.push({ ad: g.ad, sekil: g.sekil, bulundu: iyi, ...(iyi ? { olcu: boyut(k!) } : {}) }); continue } const y = path.resolve(path.dirname(p.yol), g.dosya); if (!existsSync(y)) { diags.push({ sev: 'hata', kod: 'GOVDE_YOK', msg: `${g.ad} gövdesinin dosyası bulunamadı: ${g.dosya}`, coz: 'Dosyayı projenin yanına koy ya da yolunu düzelt.', line: g.satir, src: 'sistem' }); govdeler.push({ ad: g.ad, dosya: g.dosya, bulundu: false }); continue } try { const b = readFileSync(y), a = new Agac(await govdeAc(g.dosya, b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, g.birim, g.parca)); aglar.set(g.ad, a); const s = sinir(a.t); govdeler.push({ ad: g.ad, dosya: g.dosya, ...(g.parca ? { parca: g.parca } : {}), bulundu: true, birim: g.birim, konum: g.konum, don: g.don, olcu: s.b.map((v, i) => +(v - s.a[i]).toFixed(2)), enaz: s.a.map(v => +v.toFixed(2)), encok: s.b.map(v => +v.toFixed(2)), ucgen: a.t.length / 9 }) } catch (e: any) { diags.push({ sev: 'hata', kod: 'GOVDE_BOZUK', msg: `${g.ad} gövdesi okunamadı: ${e.message}`, line: g.satir, src: 'sistem' }) } }
  const pcb = S.yerler.some(y => y.ad === 'pcb') || S.yerler.length ? kart(p) : null, den = sistemDenetle(S, p.cc, pcb, aglar), K = kablolariBul(S, p.cc, p.nl, p.guc, pcb), G = govdePozlari(S), denetlenemedi = govdeler.filter(g => !g.bulundu || !aglar.has(g.ad)).map(g => g.ad); diags.push(...den.diags, ...K.diags, ...kabloDuvar(S, K.kablolar, aglar))
  return { diags, denetlenemedi, S, aciklar: () => acikListesi(S, nesneYap(S, cisimler(S, p.cc, pcb), aglar), Date.now() + 60000), ozet: S.eklemler.length && !denetlenemedi.length ? taramaYaz(S, den, den.diags.some(d => d.sev === 'hata')) : '', kablolar: K.kablolar, veri: { govdeler, denetlenemedi, tarama: den.tarama, eklemler: S.eklemler.map(({ satir: _, ...e }) => e), yerler: S.yerler.map(y => { const z = yerPozu(y, G), c = p.cc.comps.find(c => c.id === y.ad), F = c && fizikOf(p.cc.defs.get(c.id)!, c.props); return { ad: y.ad, govde: y.govde, konum: y.p, don: y.don, sahnede: z.t.map(v => +v.toFixed(2)), ...(y.ad === 'pcb' && pcb ? { olcu: [pcb.w, pcb.h, 1.6] } : F ? { olcu: [F.en, F.boy, F.yukseklik], agirlik: F.agirlik, olcuKaynagi: F.kaynak } : {}) } }), kablolar: K.kablolar.map(k => ({ ad: k.ad, hedef: k.hedef, boy: k.boy, enUzun: +k.uzun.toFixed(1), enKisa: +k.kisa.toFixed(1), enUzunAci: k.uzunAci, hareketli: k.hareketli, cap: +k.cap.toFixed(1), teller: k.teller.map(l => ({ ...l, akim: +l.akim.toFixed(3), dusum: +l.dusum.toFixed(3) })) })), denenen: den.sayi, agirlik: +S.yerler.reduce((s, y) => { const c = p.cc.comps.find(c => c.id === y.ad); return s + (c ? fizikOf(p.cc.defs.get(c.id)!, c.props).agirlik ?? 0 : 0) }, 0).toFixed(1) } }
}
/** "Sığıyor" yerine neyin nasıl denendiğini söyler */
function taramaYaz(S: Sistem, d: Denetim, carpti: boolean): string { const a = S.eklemler.map(e => `${e.ad} ${e.en}..${e.cok}°`).join(', '); if (carpti) return `Denenen eklem aralığı: ${a}.`; return `Eklem aralığı: ${a}. ${d.tarama.adim ? `Boşluğun azaldığı yerlerde uçtaki nokta en çok ${tl(d.tarama.adim)} mm ilerletilerek denendi (${Object.entries(d.tarama.derece).map(([k, v]) => `${k} ${tl(v)}°`).join(', ')}).` : 'Bütün açılarda boşluk var; arada denenmemiş yer kalmadı.'}` }
const tl = (v: number) => v.toFixed(2).replace('.', dil.en ? '.' : ','), am = (v: number) => v < 1 ? Math.round(v * 1000) + ' mA' : tl(v) + ' A'
const diagYaz = (D: Diag[]) => D.map(d => `${d.sev === 'hata' ? '✕' : d.sev === 'uyari' ? '!' : 'i'} ${t(d.msg)}${d.line ? ` (${t(`satır ${d.line}`)})` : ''}${d.coz ? '\n    ' + t(d.coz) : ''}`).join('\n')
export async function calistir(argv: string[]): Promise<{ kod: number; yazi: string }> {
  const duz: string[] = [], o: Record<string, string | true> = {}; for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (a.startsWith('--')) { const k = a.slice(2), e = k.indexOf('='); if (e > 0) o[k.slice(0, e)] = k.slice(e + 1); else if (['cikti', 'ara', 'sure', 'gorunum', 'boyut', 'aci', 'size', 'angle', 'out', 'search', 'time', 'view'].includes(k) && argv[i + 1] !== undefined) o[k] = argv[++i]; else o[k] = true } else if (a === '-h') o.help = true; else duz.push(a) }
  for (const [a, b] of [['out', 'cikti'], ['search', 'ara'], ['time', 'sure'], ['view', 'gorunum'], ['size', 'boyut'], ['angle', 'aci'], ['yardim', 'help']]) if (o[a] !== undefined) o[b] = o[a]
  dil.en = !!o.en; if (dil.en) { const s = bul('en.txt', '../src/core/en.txt'); if (s) sozlukYukle(readFileSync(s, 'utf8')) }
  const J = !!o.json, son = (kod: number, veri: any, yazi: string) => ({ kod, yazi: J ? JSON.stringify(veri, null, 2) : yazi }), k = ({ check: 'denetle', run: 'calistir', materials: 'malzeme', bom: 'malzeme', power: 'guc', parts: 'parcalar', system: 'sistem', shape: 'sekil', shapes: 'sekil', image: 'goruntu', guide: 'rehber' } as Record<string, string>)[duz[0]] ?? duz[0], cikti = typeof o.cikti === 'string' ? o.cikti : undefined
  const YR = () => dil.en ? YARDIM.split('\n').map(l => { const m = l.match(/^(\s{2}--\S+(?: <[^>]+>)?\s{2,})(\S.*)$/) ?? l.match(/^(\s{2}.{22,29}\s)(\S.*)$/) ?? l.match(/^(\s{2}\S.*?\s{2,})(\S.*)$/); return m ? m[1] + t(m[2].trim()) : t(l) }).join('\n') : YARDIM
  if (o.surum || o.version) return { kod: 0, yazi: SURUM }; if (!k || o.help || k === 'help' || k === 'yardim') return { kod: k || o.help ? 0 : 2, yazi: YR() }
  paketler()
  switch (k) {
    case 'rehber': { const g = dil.en ? rehberEn(registry.all(), registry.bekleyen()) : rehber(registry.all(), registry.bekleyen()); if (cikti) { writeFileSync(cikti, g); return { kod: 0, yazi: cikti } } return { kod: 0, yazi: g } }
    case 'parcalar': { const q = norm(typeof o.ara === 'string' ? o.ara : duz[1] ?? ''), L = registry.all().filter(d => !q || norm([d.id, tipEn(d.id), d.ad, t(d.ad), d.kat, ...d.alias].join(' ')).includes(q)).map(d => { const F = fizikOf(d, Object.fromEntries(Object.entries(d.props).map(([k, p]) => [k, p.def]))); return { id: dil.en ? tipEn(d.id) : d.id, ad: t(d.ad), tur: t(d.kat), aciklama: t(d.acik), pinler: d.pins.filter(p => !p.hide).slice(0, d.id === 'breadboard' ? 8 : 99).map(p => p.n), ayarlar: Object.fromEntries(Object.entries(d.props).map(([k, p]) => [k, p.sec ?? p.def])), girisler: d.inputs?.map(i => i.k) ?? [], olcu: [F.en, F.boy, F.yukseklik], agirlik: F.agirlik, olcuKaynagi: F.kaynak } }); return son(L.length ? 0 : 1, L, L.map(d => `${d.id.padEnd(22)} ${d.ad}\n    ${t('Pinler:')} ${d.pinler.join(' ')}`).join('\n') || t('Uyan parça yok.')) }
    case 'denetle': { const p = ac(duz[1]), D = [...p.diags]; if (p.doc.sistem.trim() && !hatali(p.cc.diags)) D.push(...(await sistem(p)).diags); D.push(...malzemeListesi(p.doc.malzeme, p.cc, p.nl, p.guc).diags); return son(hatali(D) ? 1 : 0, { gecti: !hatali(D), parca: p.cc.comps.length, baglanti: p.cc.wires.length, sorunlar: D.map(D2) }, D.length ? diagYaz(D) : t('Sorun bulunmadı.')) }
    case 'calistir': {
      const p = ac(duz[1]), agir = p.diags.filter(d => d.sev === 'hata' && (d.src === 'kod' || d.src === 'kart' || p.cc.diags.includes(d))); if (agir.length) return son(1, { gecti: false, sorunlar: agir.map(D2) }, diagYaz(agir))
      if (p.doc.senaryo.trim()) { const r = runSenaryo(p.cc, p.doc.kod, p.doc.senaryo), D = [...r.diags, ...r.simDiags]; return son(r.ok ? 0 : 1, { gecti: r.ok, adimlar: r.adimlar.map(a => ({ satir: a.line, adim: a.text, sonuc: a.ok, olculen: t(a.msg), ms: +a.t.toFixed(1) })), sorunlar: D.map(D2) }, [...r.adimlar.map(a => `${a.ok === null ? '·' : a.ok ? '✓' : '✕'} ${a.t.toFixed(0).padStart(6)} ms  ${a.text}${a.msg ? '  → ' + t(a.msg) : ''}`), diagYaz(D), t(r.ok ? 'Senaryo geçti.' : 'Senaryo başarısız.')].filter(Boolean).join('\n')) }
      const w = new World(p.cc, p.doc.kod), ms = Math.min(120000, Number(o.sure) || 2000); w.run(ms * 1000); const seri = Object.fromEntries([...w.serial].map(([k, v]) => [k, u8(v)])), olcum = Object.fromEntries([...w.views].map(([k, v]) => [k, Object.fromEntries(Object.entries(v).filter(([a, x]) => typeof x === 'number' && ['v', 'i', 'on', 'on_i', 'ang', 'rpm', 'freq', 'w'].includes(a)).map(([a, x]) => [a, +(x as number).toFixed(4)]))]).filter(([, v]) => Object.keys(v as any).length)); return son(hatali(w.diags) ? 1 : 0, { gecti: !hatali(w.diags), ms, seri, olcum, sorunlar: w.diags.map(D2) }, [...Object.entries(seri).map(([k, v]) => `[${k}]\n${v.trimEnd()}`), diagYaz(w.diags) || t('Sorun bulunmadı.')].join('\n'))
    }
    case 'pcb': {
      const p = ac(duz[1]), agir = p.diags.filter(d => p.cc.diags.includes(d) && d.sev === 'hata'); if (agir.length) return son(1, { gecti: false, sorunlar: agir.map(D2) }, diagYaz(agir)); let b = kart(p, Math.min(200, Number(o.ara) || 0)); if (o.duzelt) { const y = duzelt(p.doc.devre, p.doc.pcb, p.cc, b, uretimDenetle(b)); if (y.devre !== p.doc.devre || y.pcb !== p.doc.pcb) { let m = readFileSync(p.yol, 'utf8'); const koy = (ad: string, v: string) => { const re = new RegExp('^```' + ad + '[^\\n]*\\n[\\s\\S]*?^```[ \\t]*$', 'm'), B = '```' + ad + '\n' + v.trim() + '\n```'; m = re.test(m) ? m.replace(re, () => B) : m.trimEnd() + '\n\n' + B + '\n' }; if (y.devre !== p.doc.devre) koy('devre', y.devre); if (y.pcb !== p.doc.pcb) koy('pcb', y.pcb); writeFileSync(p.yol, m); Object.assign(p, ac(p.yol)); b = kart(p, Math.min(200, Number(o.ara) || 0)) } } const dosyalar: string[] = [], K = cikti ?? path.join(path.dirname(p.yol), path.basename(p.yol).replace(/\.\w+$/, '') + '-pcb'), ad = path.basename(p.yol).replace(/\.\w+$/, '').replace(/[^\p{L}\w-]+/gu, '-'), yaz = (f: string, v: string | Uint8Array) => { mkdirSync(path.dirname(path.join(K, f)), { recursive: true }); writeFileSync(path.join(K, f), v); dosyalar.push(path.join(K, f)) }
      const den = uretimDenetle(b), kotu = hatali(b.diags) || den.some(k => k.durum === 'hata'); for (const [f, v] of Object.entries(uretimPaketi(b, ad, dil.en, id => t(registry.get(id)?.ad ?? id), new Date().toISOString()))) yaz((/\.(gbr|drl|gbrjob)$/.test(f) ? 'gerber/' : '') + f, v); yaz(ad + '-kart.glb', kartGlb(b, p.cc)); yaz(ad + '-kart.stl', kartStl(b, p.cc))
      if (o.yerlestir) { const m = readFileSync(p.yol, 'utf8'), y = writePcb(b), re = /^```pcb[^\n]*\n[\s\S]*?^```[ \t]*$/m, B = '```pcb\n' + y + '\n```'; writeFileSync(p.yol, re.test(m) ? m.replace(re, () => B) : m.trimEnd() + '\n\n' + B + '\n') }
      return son(kotu ? 1 : 0, { gecti: !kotu, olcu: [b.w, b.h], katman: b.kural.katman, yolBoyu: Math.round(b.tracks.reduce((s, q) => s + Math.hypot(q.x2 - q.x1, q.y2 - q.y1), 0)), gecis: b.vias.length, eksik: b.unrouted.length, denetim: den.map(k => ({ ad: t(k.ad), durum: k.durum, ayrinti: t(k.ayrinti), ...(k.coz ? { cozum: t(k.coz) } : {}) })), guc: { hatlar: b.guc!.hatlar.map(h => ({ ad: h.ad, akim: +h.A.toFixed(3), yuk: +h.oran.toFixed(3), dusum_mV: +(h.dusum * 1000).toFixed(1) })), enSicak: +b.guc!.isi.en.toFixed(1) }, sorunlar: b.diags.map(D2), dosyalar }, [`${b.w} x ${b.h} mm · ${t(`${b.vias.length} geçiş`)} · ${t(`${b.unrouted.length} eksik bağlantı`)}`, ...den.map(k => `${{ ok: '✓', uyari: '!', hata: '✕' }[k.durum]} ${t(k.ad)}: ${t(k.ayrinti)}${k.coz ? ' ' + t(k.coz) : ''}`), kotu ? t('Kart üretime hazır değil.') : t('Kart üretime hazır.'), ...dosyalar].join('\n'))
    }
    case 'malzeme': { const p = ac(duz[1]), L = malzemeListesi(p.doc.malzeme, p.cc, p.nl, p.guc), csv = malzemeCsv(L, t); if (cikti) { mkdirSync(path.dirname(path.resolve(cikti)), { recursive: true }); writeFileSync(cikti, csv) } return son(hatali(L.diags) ? 1 : 0, { kalemler: L.kalemler.map(k => ({ parcalar: k.adlar, tur: k.tur, ad: t(k.ad), deger: k.deger, kilif: k.kilif, adet: k.adet, secim: k.secim && { urun: k.secim.urun, fiyat: k.secim.fiyat, para: k.secim.para, magaza: k.secim.magaza, tarih: k.secim.tarih, elimde: k.secim.elimde, tahmin: k.secim.tahmin }, muadil: k.muadil })), ek: L.ek.map(e => ({ urun: e.urun, adet: e.adet, fiyat: e.fiyat, para: e.para, elimde: e.elimde, tahmin: e.tahmin })), toplam: L.toplam, fiyatsiz: L.fiyatsiz, tahminli: L.tahminli, elde: L.elde, sorunlar: L.diags.map(D2) }, [...L.kalemler.map(k => `${String(k.adet).padStart(3)} x ${(k.secim?.urun || [t(k.ad), k.deger].filter(Boolean).join(' ')).padEnd(40)} ${k.secim?.elimde ? t('elimde') : k.secim?.fiyat !== undefined ? tl(k.secim.fiyat * k.adet) + ' ' + k.secim.para : '–'}  (${k.adlar.join(', ')})`), ...L.ek.map(e => `${String(e.adet).padStart(3)} x ${e.urun.padEnd(40)} ${e.elimde ? t('elimde') : e.fiyat !== undefined ? tl(e.fiyat * e.adet) + ' ' + e.para : '–'}`), `${t('Alınacakların toplamı')}: ${Object.entries(L.toplam).map(([p, v]) => tl(v) + ' ' + p).join(' + ') || '0 TL'}${L.fiyatsiz ? ' · ' + t(`${L.fiyatsiz} kalemin fiyatı yok`) : ''}`, diagYaz(L.diags)].filter(Boolean).join('\n')) }
    case 'guc': { const p = ac(duz[1]), R = p.guc.raylar; return son(R.some(r => r.pay !== undefined && r.ort > r.sinir!) ? 1 : 0, R.map(r => ({ hat: r.ad, gerilim: r.volt, ortalama: +r.ort.toFixed(3), enYuksek: +r.tepe.toFixed(3), sinir: r.sinir, pay: r.pay === undefined ? undefined : +r.pay.toFixed(3), pilSaat: r.sure && +r.sure.toFixed(2), baglantiSayisi: r.uc, yukler: r.yukler.map(y => ({ parca: y.c, ortalama: +y.ort.toFixed(3), enYuksek: +y.tepe.toFixed(3) })) })), R.map(r => `${r.ad} (${r.volt} V): ${t('ortalama')} ${am(r.ort)}, ${t('en çok')} ${am(r.tepe)}${r.sinir !== undefined ? `, ${t('sınır')} ${am(r.sinir)}, ${t('pay')} ${r.pay! < 0 ? '-' : ''}${am(Math.abs(r.pay!))}` : ''}${r.sure ? `, ${t('pil')} ${tl(r.sure)} ${t('saat')}` : ''}\n${r.yukler.map(y => `    ${y.c}: ${am(y.tepe)}`).join('\n')}`).join('\n') || t('Besleme hattı bulunamadı.')) }
    case 'sistem': { const p = ac(duz[1]); if (!p.doc.sistem.trim()) return son(1, { gecti: false, sorunlar: [{ onem: 'hata', ileti: t('Projede sistem bloğu yok.') }] }, t('Projede sistem bloğu yok.')); const r = await sistem(p); if (cikti) { mkdirSync(cikti, { recursive: true }); writeFileSync(path.join(cikti, 'kablolar.csv'), kesimListesi(r.kablolar, t)); if (r.S.eklemler.length && !r.denetlenemedi.length) writeFileSync(path.join(cikti, 'aciklar.csv'), acikCsv(r.aciklar(), t)) } return son(hatali(r.diags) ? 1 : 0, { gecti: !hatali(r.diags), ...r.veri, sorunlar: r.diags.map(d => ({ ...D2(d), ...((d as any).mm ? { mm: +(d as any).mm.toFixed(2) } : {}), ...((d as any).aci ? { aci: (d as any).aci } : {}), ...((d as any).basla ? { ilkDegme: (d as any).basla } : {}) })) }, [...r.veri.govdeler.map(g => `${g.ad}: ${g.bulundu ? g.olcu.join(' x ') + ' mm' : t('dosya yok')}`), ...r.kablolar.map(k => `${t('Kablo')} ${k.ad} → ${k.hedef === k.ad ? 'pcb' : k.hedef}: ${k.boy} mm, ${k.teller.length} ${t('tel')}`), diagYaz(r.diags), r.denetlenemedi.length ? t(`Denetlenemedi: ${r.denetlenemedi.join(', ')}`) : r.diags.some(d => d.sev !== 'bilgi') ? '' : t('Çarpışma bulunmadı.'), t(r.ozet)].filter(Boolean).join('\n')) }
    case 'sekil': { const p = ac(duz[1]), adlar = Object.keys(p.doc.sekil); if (!adlar.length) return son(1, { gecti: false, sorunlar: [{ onem: 'hata', ileti: t('Projede sekil bloğu yok.') }] }, t('Projede sekil bloğu yok.')); const D: Diag[] = [], G: any[] = [], parcalar: { ad: string; tri: Float32Array }[] = [], dosyalar: string[] = []
      for (const a of adlar) { const k = await sekilKur(p, a), iyi = k.tri.length > 0 && !hatali(k.diags); D.push(...k.diags); G.push({ ad: a, gecti: iyi, olcu: boyut(k), hacimCm3: +(k.hacim / 1000).toFixed(2), agirlikPla: +(k.hacim / 1000 * 1.24).toFixed(1), parca: k.parca, ucgen: k.tri.length / 9 }); if (iyi) parcalar.push({ ad: a, tri: k.tri }) }
      if (cikti) { mkdirSync(cikti, { recursive: true }); for (const q of parcalar) { const Z = (await import('jszip')).default, z = new Z(); for (const [k, v] of Object.entries(ucmf([q]))) z.file(k, v); const st = await stepHazirla([await sekilKur(p, q.ad, 0.01).then(k => ({ ad: q.ad, tri: k.tri, kose: k.kose }))], new Date().toISOString().slice(0, 19)); for (const x of st.sapan) D.push({ sev: 'uyari', kod: 'STEP_SAPMA', msg: `${x.ad}: STEP dosyası geri okununca hacim %${x.fark} farklı.`, coz: 'Ölçüsünü CAD programında denetle ya da 3MF kullan.', src: 'sekil', govde: x.ad }); for (const [u, v] of [['stl', stlYaz([q.tri])], ['3mf', await z.generateAsync({ type: 'uint8array', compression: 'DEFLATE' })], ['step', st.metin]] as const) { const y = path.join(cikti, q.ad + '.' + u); writeFileSync(y, v); dosyalar.push(y) } } }
      return son(hatali(D) ? 1 : 0, { gecti: !hatali(D), govdeler: G, dosyalar, sorunlar: D.map(d => ({ ...D2(d), sekil: d.govde })) }, [...G.map(g => `${g.ad}: ${g.olcu.join(' x ')} mm · ${tl(g.hacimCm3)} cm³ · ${t(`en çok ${Math.ceil(g.agirlikPla)} g PLA`)}`), ...adlar.map(a => D.filter(d => d.govde === a)).filter(x => x.length).map(x => `${x[0].govde}:\n` + diagYaz(x)), ...dosyalar].join('\n')) }
    case 'goruntu': { if (!duz[1] || !existsSync(duz[1])) ac(duz[1]); const y = cikti ?? 'devre.png', g = String(o.gorunum ?? 'devre'); const b = typeof o.boyut === 'string' ? o.boyut.match(/^(\d{2,4})x(\d{2,4})$/i) : null; if (o.boyut !== undefined && !b) throw new Kul(`Boyut anlaşılamadı: ${o.boyut} (örnek: 1920x1080)`); if (o.aci !== undefined && !/^(on|arka|sol|sag|ust|alt|front|back|left|right|top|bottom|-?\d+(\.\d+)?,-?\d+(\.\d+)?)$/.test(String(o.aci))) throw new Kul(`Bakış açısı anlaşılamadı: ${o.aci} (örnek: on, sag, ust ya da 45,30)`); await goruntu(ev, duz[1], g, y, dil.en, { boyut: b ? [+b[1], +b[2]] : undefined, aci: o.aci === undefined ? undefined : String(o.aci) }); return son(0, { dosya: path.resolve(y) }, y) }
    default: throw new Kul(`Bilinmeyen komut: ${duz[0]}`)
  }
}
export { Kul }
