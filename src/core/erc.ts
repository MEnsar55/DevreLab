import { appendLines, findPin, pinGroup, wireText, tipYaz } from './dsl'
import type { Netlist } from './netlist'
import type { Compiled } from './mcu/codegen'
import { gucHesapla } from './guc'
import { SERVO } from './parts'
import type { Circuit, Comp, Diag, PartDef, Wire } from './types'
/** Çalıştırmadan yapılan devre denetimi. Her bulgu neden + çözüm (ve mümkünse tek tık düzeltme) içerir. */
const NEED: Record<string, [string, number, number]> = { 'hc-sr04': ['VCC', 4.5, 5.6], role: ['VCC', 4.2, 5.8], 'lcd1602-i2c': ['VCC', 4, 5.8], lcd1602: ['VDD', 4, 5.8], pir: ['VCC', 4.5, 20], 'gaz-mq2': ['VCC', 4.5, 5.6], neopixel: ['VCC', 3.4, 5.6], oled: ['VCC', 2.8, 5.6], dht11: ['VCC', 3, 5.6], dht22: ['VCC', 3, 5.6], ne555: ['VCC', 4.4, 16.5], l293d: ['VCC', 4.4, 7], '74hc595': ['VCC', 2, 6.5], lm35: ['VCC', 4, 30], tmp36: ['VCC', 2.7, 5.6], 'step-motor': ['VCC', 4.3, 12.5], 'hc-05': ['VCC', 3.6, 6], sim800l: ['VCC', 3.4, 4.4] }
const OUT5 = new Set(['hc-sr04.ECHO', 'gaz-mq2.AO', 'gaz-mq2.DO', 'joystick.VRX', 'joystick.VRY', 'toprak-nem.AO', 'lm358.1OUT', 'lm358.2OUT', 'ne555.OUT'])
/** Akımı kesilince ters gerilim üreten yükler */
const BOBINLI = (d: PartDef, c: Comp) => ['dc-motor', 'vana', 'pompa'].includes(d.model ?? d.id) || ((d.model ?? d.id) === 'yuk' && c.props.bobin)
const ANALOG = new Set(['potansiyometre.OUT', 'lm35.OUT', 'tmp36.OUT', 'toprak-nem.AO', 'gaz-mq2.AO', 'joystick.VRX', 'joystick.VRY'])
export function nextId(c: Circuit, p: string) { const s = new Set(c.comps.map(x => x.id.toLowerCase())); for (let i = 1; ; i++) if (!s.has(p + i)) return p + i }
export function erc(cc: Circuit, nl: Netlist, codes: Map<string, Compiled>): Diag[] {
  const out: Diag[] = [], by = new Map(cc.comps.map(c => [c.id, c])), D = (c: Comp) => cc.defs.get(c.id)!
  const add = (sev: Diag['sev'], kod: string, comps: string[], msg: string, neden?: string, coz?: string, fix?: Diag['fix']) => out.push({ sev, kod, comps, msg, neden, coz, fix, src: 'devre', line: by.get(comps[0]?.split('.')[0])?.line })
  const net = (c: Comp, p: string) => nl.nets[nl.at(c.id, findPin(D(c), p)?.n ?? '')]
  const real = (n: Netlist['nets'][0]) => n.pins.filter(q => D(by.get(q.c)!).id !== 'breadboard')
  const others = (n: Netlist['nets'][0] | undefined, c: Comp) => n ? real(n).filter(q => q.c !== c.id) : []
  const insertR = (c: Comp, pin: string, val: string): Diag['fix'] => ({ ad: `${val} direnç ekle`, run: src => {
    const id = nextId(cc, 'r'), w = cc.wires.find(w => (w.a.c === c.id && w.a.p === pin) || (w.b.c === c.id && w.b.p === pin)); if (!w) return src
    const L = src.split('\n'), same = cc.wires.filter(x => x.line === w.line), far = w.a.c === c.id && w.a.p === pin ? w.b : w.a, col = w.color ? { ...w } : w
    const rep = [...same.filter(x => x !== w).map(wireText), `${far.c}.${far.p} > ${id} > ${c.id}.${pin}`]; void col; L.splice(w.line - 1, 1, ...rep); return [`${id} = ${tipYaz('direnc')} ${val}`, ...L].join('\n') } })
  // --- hat çakışmaları
  for (const n of nl.nets) {
    const r = real(n), pw = r.filter(q => q.p.t === 'pwr'), gn = r.filter(q => q.p.t === 'gnd'), who = (a: typeof r) => a.map(q => q.c + '.' + q.p.n)
    const same = (q: (typeof r)[0]) => D(by.get(q.c)!).kat === 'Güç' && q.p.t === 'pwr'
    if (pw.length && gn.length && !pw.every(q => same(q) && gn.every(g => D(by.get(g.c)!).kat === 'Güç' && g.c !== q.c))) add('hata', 'KISA_DEVRE', [...who(pw), ...who(gn)], `Kısa devre: ${who(pw).join(', ')} doğrudan ${who(gn).slice(0, 3).join(', ')} ile birleşiyor.`, 'Besleme ile toprak arasında direnç olmayınca çok yüksek akım akar; kart veya pil zarar görür.', 'Bu iki hattı birleştiren kabloyu kaldır.')
    const vs = new Set((pw.length > 1 ? pw.filter(q => q.p.n !== 'VIN') : pw).map(q => q.p.v ?? by.get(q.c)!.props.gerilim)); if (vs.size > 1) add('hata', 'FARKLI_GERILIM', who(pw), `Farklı gerilimler aynı hatta: ${pw.map(q => `${q.c}.${q.p.n} (${q.p.v ?? by.get(q.c)!.props.gerilim} V)`).join(' ile ')}.`, 'Yüksek gerilim düşük gerilimli kaynağa ters akım basar.', 'Hatları ayır; yalnızca GND ortak olsun.')
    { const kg = pw.filter(q => D(by.get(q.c)!).kat === 'Güç'), ks = [...new Set(kg.map(q => q.c))]; if (vs.size === 1 && ks.length > 1) add('uyari', 'PARALEL_KAYNAK', who(kg), `${ks.join(' ile ')} kaynaklarının artı uçları doğrudan birleşik.`, 'Gerilimler tam eşit olmadığı için biri diğerine akım basar; yükü de eşit paylaşmazlar.', 'Her kaynağın artısına çıkışa bakan bir Schottky diyot koy ya da yükleri iki kaynağa böl; GND ortak kalsın.') }
    const os = r.filter(q => q.p.t === 'out'); if (os.length > 1) add('hata', 'CIKIS_CAKISMA', who(os), `Çıkışlar birbirine bağlı: ${who(os).join(', ')}.`, 'Biri HIGH diğeri LOW olduğunda aralarında kısa devre oluşur.', 'Çıkışları ayrı pinlere bağla.')
    if (os.length && (pw.length || gn.length)) { const o = os[0]; add('hata', 'CIKIS_BESLEME', who([o, ...pw, ...gn]), `${o.c}.${o.p.n} çıkışı doğrudan ${pw.length ? 'beslemeye' : 'toprağa'} bağlı.`, 'Çıkış aşırı akımla bozulur.') }
  }
  // --- parça kuralları
  const isDrive = (q: { c: string; p: any }) => q.p.gpio !== undefined || q.p.t === 'pwr' || q.p.t === 'out'
  for (const c of cc.comps) {
    const d = D(c), P = (p: string) => findPin(d, p)
    if (d.id === 'breadboard') continue
    const conn = d.pins.filter(p => { const n = nl.nets[nl.at(c.id, p.n)]; return real(n).some(q => q.c !== c.id) })
    if (!conn.length) { if (cc.comps.length > 1) add('uyari', 'BAGLANTISIZ', [c.id], `${c.id} (${d.ad}) hiçbir yere bağlı değil.`, undefined, 'Pinlerini bağla ya da parçayı sil.'); continue }
    if (d.id === 'led') {
      const a = net(c, 'A'), k = net(c, 'K'); if (!others(a, c).length || !others(k, c).length) add('uyari', 'EKSIK_UC', [c.id], `${c.id} LED'inin ${others(a, c).length ? 'katot (-)' : 'anot (+)'} ucu boşta.`, 'Devre tamamlanmadığı için yanmaz.')
      else { const da = others(a, c).filter(isDrive), dk = others(k, c).filter(isDrive); if (da.length && (k.gnd || dk.length)) add('hata', 'LED_DIRENC', [c.id], `${c.id} LED'inde seri direnç yok.`, 'LED akımı kendisi sınırlamaz; hem LED hem pin zarar görür.', `${da[0].c}.${da[0].p.n} ile ${c.id} arasına 220 Ω direnç koy.`, insertR(c, P('A')!.n, '220')); if (a.gnd && (dk.some(q => q.p.t === 'pwr'))) add('hata', 'LED_TERS', [c.id], `${c.id} ters bağlı: anot GND'de, katot artıda.`, 'LED yalnızca anottan katoda akım geçirir.', 'İki ucu yer değiştir.') }
    }
    if ((d.id === 'npn' || d.id === 'pnp') && others(net(c, 'B'), c).some(isDrive)) add('hata', 'BAZ_DIRENC', [c.id], `${c.id} transistörünün baz ucunda direnç yok.`, 'Baz-emiter arası diyot gibidir; pin aşırı akımla zarar görür.', 'Pin ile baz arasına 1 kΩ direnç koy.', insertR(c, 'B', '1k'))
    if (BOBINLI(d, c) || ['yuk', 'fan'].includes(d.model ?? d.id)) { const motor = ['dc-motor', 'pompa', 'fan'].includes(d.id)
      const g = [...others(net(c, '1'), c), ...others(net(c, '2'), c)]; const io = g.find(q => q.p.gpio !== undefined); if (io) add('hata', 'MOTOR_PIN', [c.id, `${io.c}.${io.p.n}`], motor ? `${c.id} motoru doğrudan ${io.c}.${io.p.n} pinine bağlı.` : `${c.id} doğrudan ${io.c}.${io.p.n} pinine bağlı.`, motor ? 'Motor yüzlerce mA çeker, pin en fazla 20-40 mA verebilir.' : 'Bu yük pinin verebileceğinden (20-40 mA) çok akım çeker.', 'Transistör/MOSFET veya L293D sürücü kullan.')
      const sw = g.find(q => ['npn', 'nmos', 'pnp'].includes(D(by.get(q.c)!).id)); if (sw && BOBINLI(d, c)) { const n1 = nl.at(c.id, '1'), n2 = nl.at(c.id, '2'); const dio = cc.comps.some(x => ['diyot', 'schottky'].includes(D(x).id) && new Set([nl.at(x.id, 'A'), nl.at(x.id, 'K'), n1, n2]).size === 2); if (!dio) { const lo = others(net(c, '1'), c).includes(sw) ? '1' : '2', hiP = lo === '1' ? '2' : '1'; add('uyari', 'MOTOR_DIYOT', [c.id], motor ? `${c.id} motorunda koruma diyodu yok.` : `${c.id} üzerinde koruma diyodu yok.`, motor ? 'Motor kapanınca yüksek ters gerilim üretir ve transistörü bozar.' : 'Bobin kapanınca yüksek ters gerilim üretir ve transistörü bozar.', motor ? 'Motora ters paralel 1N4007 bağla.' : 'Bobine ters paralel 1N4007 bağla.', { ad: 'Diyot ekle', run: s => { const id = nextId(cc, 'd'); return appendLines(s, [`${id} = ${tipYaz('diyot')}`, `${c.id}.${lo} > ${id}.A`, `${id}.K > ${c.id}.${hiP}`]) } }) } }
    }
    const nd = NEED[d.id] ?? (d.id === 'servo' ? ['VCC', ...SERVO[c.props.model as string].v] as [string, number, number] : d.besleme && d.pins.find(p => p.t === 'in') ? [d.pins.find(p => p.t === 'in')!.n, ...d.besleme] as [string, number, number] : undefined)
    if (['vana', 'pompa', 'yuk', 'fan'].includes(d.model ?? d.id)) { const a = net(c, '1'), b = net(c, '2'), v = a.volt ?? b.volt; if (!others(a, c).length || !others(b, c).length) add('uyari', 'EKSIK_UC', [c.id], `${c.id}.${others(a, c).length ? '2' : '1'} ucu boşta.`, 'Devre tamamlanmadığı için çalışmaz.'); else if (v !== undefined && (v > c.props.gerilim * 1.25 || v < c.props.gerilim * 0.75)) add('uyari', 'YUK_GERILIM', [c.id], `${c.id} ${c.props.gerilim} V için; bağlı olduğu hat ${v} V.`, v > c.props.gerilim ? 'Fazla gerilim bobini ısıtır ve yakar.' : 'Düşük gerilimde çalışmayabilir.', 'Uygun gerilimli kaynak kullan ya da parçanın gerilim değerini düzelt.') }
    if (nd) { const v = net(c, nd[0]); if (!others(v, c).length) add('hata', 'BESLEME_YOK', [c.id], `${c.id}.${nd[0]} beslemeye bağlı değil.`, 'Besleme olmadan çalışmaz.', `${nd[1]}-${nd[2]} V'luk bir hatta bağla.`); else if (v.volt !== undefined && !v.gnd && (v.volt < nd[1] || v.volt > nd[2])) add(v.volt > nd[2] ? 'hata' : 'uyari', v.volt > nd[2] ? 'BESLEME_YUKSEK' : 'BESLEME_DUSUK', [c.id], `${c.id} ${v.volt} V ile besleniyor; ${nd[1]}-${nd[2]} V ister.`, v.volt > nd[2] ? 'Parça bozulur.' : 'Kararsız çalışır ya da hiç çalışmaz.', 'Uygun gerilim hattına bağla.')
      const g = d.pins.find(p => p.t === 'gnd'); if (g && !others(nl.nets[nl.at(c.id, g.n)], c).length) add('hata', 'GND_YOK', [c.id], `${c.id}.${g.n} toprağa bağlı değil.`, 'Akımın dönüş yolu yok.', 'GND hattına bağla.') }
    if (d.board) {
      const b = d.board, code = codes.get(c.id), used = new Map<number, number>(); for (const u of code?.uses ?? []) if (!used.has(u.pin)) used.set(u.pin, u.line)
      const pinOf = new Map(d.pins.filter(p => p.gpio !== undefined).map(p => [p.gpio!, p]))
      for (const p of d.pins) { if (p.gpio === undefined) continue; const o = others(nl.nets[nl.at(c.id, p.n)], c); if (!o.length) continue
        if (b.notes[p.gpio]) add('bilgi', 'OZEL_PIN', [c.id + '.' + p.n], `${c.id}.${p.n}: ${b.notes[p.gpio]}`, undefined, 'Mümkünse başka bir pin kullan.')
        if (b.fam === 'rpi') { const h = o.find(q => ANALOG.has(D(by.get(q.c)!).id + '.' + q.p.n)); if (h) add('uyari', 'PI_ANALOG', [c.id + '.' + p.n, h.c], `${h.c}.${h.p.n} analog çıkış verir ama Raspberry Pi'de analog giriş yoktur.`, 'Pi pinleri yalnızca HIGH/LOW okur; ara değerler kaybolur.', "Analog sensörler için Pico, ESP32 ya da Arduino kullan.") }
        if (b.vio < 4) { const h = o.find(q => { const oc = by.get(q.c)!, od = D(oc); if (!OUT5.has(od.id + '.' + q.p.n)) return false; const v = nl.nets[nl.at(oc.id, NEED[od.id]?.[0] ?? 'VCC')]; return (v?.volt ?? 0) > 4 }); if (h) add('hata', 'SEVIYE_5V', [c.id + '.' + p.n, h.c], `${h.c}.${h.p.n} 5 V verir, ${c.id}.${p.n} en fazla ${b.vio} V kaldırır.`, 'Kartın pini zamanla ya da hemen bozulur.', 'Araya 1k + 2k gerilim bölücü koy ya da sensörü 3.3 V uyumlu modelle değiştir.') } }
      for (const [g, ln] of used) { const p = pinOf.get(g); if (g === b.led && !p) continue; if (!p) { if (g >= 0 && g < 200 && b.fam !== 'avr') out.push({ sev: 'uyari', kod: 'PIN_CIKMIYOR', msg: `Koddaki ${g} numaralı pin ${d.ad} üzerinde yok.`, line: ln, src: 'kod', comps: [c.id] }); continue } if (g !== b.led && g !== b.flas && !d.pins.some(q => q.gpio === g && others(nl.nets[nl.at(c.id, q.n)], c).length)) out.push({ sev: 'uyari', kod: 'KOD_DEVRE', msg: `Kod ${p.n} pinini kullanıyor ama devrede bu pine bir şey bağlı değil.`, coz: 'Pin numarasını düzelt ya da eksik bağlantıyı yap.', line: ln, src: 'kod', comps: [c.id + '.' + p.n] }) }
    }
  }
  // --- kaynak bu yükleri taşır mı?
  const vir = (v: number) => (v < 1 ? Math.round(v * 1000) + ' mA' : v.toFixed(1).replace('.', ',') + ' A')
  for (const r of gucHesapla(cc, nl).raylar) if (r.sinir !== undefined && r.tepe > r.sinir * 1.02) { const cok = r.ort > r.sinir, kim = r.yukler.slice(0, 3).map(y => y.c).join(', '); add(cok ? 'uyari' : 'bilgi', cok ? 'GUC_YETMEZ' : 'GUC_SINIRDA', [r.kaynak], cok ? `${r.ad} hattına bağlı parçalar ortalama ${vir(r.ort)} ister, kaynak ${vir(r.sinir)} verir.` : `${r.ad} hattı aynı anda en çok ${vir(r.tepe)} isteyebilir, kaynak ${vir(r.sinir)} verir.`, `En çok akım çekenler: ${kim}.`, 'Daha güçlü kaynak kullan ya da büyük yükleri ayrı kaynaktan besle; GND ortak kalsın.') }
  // --- ortak toprak
  const src = cc.comps.filter(c => D(c).board || D(c).kat === 'Güç' && D(c).id !== '7805'), gs = new Map<number, string[]>()
  for (const c of src) { const g = D(c).pins.find(p => p.t === 'gnd'); if (!g) continue; const n = nl.at(c.id, g.n); if (!D(c).pins.some(p => others(nl.nets[nl.at(c.id, p.n)], c).length)) continue; gs.set(n, [...(gs.get(n) ?? []), c.id]) }
  if (gs.size > 1) { const seri = [...gs.keys()].some(n => real(nl.nets[n]).some(q => q.p.t === 'pwr')); if (!seri) { const [a, b] = [...gs.values()].map(x => x[0]); const ga = D(by.get(a)!).pins.find(p => p.t === 'gnd')!.n, gb = D(by.get(b)!).pins.find(p => p.t === 'gnd')!.n; if (share(a, b)) add('hata', 'ORTAK_GND', [a, b], `${a} ile ${b} toprakları ortak değil.`, 'Sinyallerin ortak bir referansı olmadığı için devre çalışmaz ya da rastgele davranır.', `${a}.${ga} ile ${b}.${gb} arasını bağla.`, { ad: 'GND hatlarını birleştir', run: s => appendLines(s, [`${a}.${ga} > ${b}.${gb} : siyah`]) }) } }
  /** Röle kontağı ve optokuplör çıkışı öteki uçlardan yalıtılmıştır; oradan karşıya geçilince ortak toprak gerekmez */
  function yan(d: PartDef, p: string) { return d.id === 'role' ? +/^(COM|NO|NC)$/.test(p) : d.id === 'pc817' ? +/^(C|E)$/.test(p) : d.behav?.kontak?.some(k => k.a === p || k.b === p) ? 1 : 0 }
  function share(a: string, b: string) { const seen = new Set([a + '/0']), st: [string, number][] = [[a, 0]]; while (st.length) { const [k, y] = st.pop()!, c = by.get(k)!; for (const p of D(c).pins) if (yan(D(c), p.n) === y) for (const q of others(nl.nets[nl.at(c.id, p.n)], c)) { const z = yan(D(by.get(q.c)!), q.p.n), t = q.c + '/' + z; if (q.c === b) return true; if (!seen.has(t)) { seen.add(t); st.push([q.c, z]) } } } return false }
  const ad = new Map<string, string>(); for (const c of cc.comps) if (c.props.adres) { const k = c.props.adres.toLowerCase() + nl.at(c.id, 'SDA'); if (ad.has(k)) add('hata', 'I2C_CAKISMA', [ad.get(k)!, c.id], `${ad.get(k)} ve ${c.id} aynı I2C adresini kullanıyor (${c.props.adres}).`, undefined, 'Birinin adresini değiştir.'); else ad.set(k, c.id) }
  return out
}
export const pinsOf = (d: PartDef, n: string) => { const p = findPin(d, n); return p ? pinGroup(d, p) : [] }
export type { Wire }
