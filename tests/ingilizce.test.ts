import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { afterEach, beforeAll, expect, it } from 'vitest'
import { kur } from './util'
import { dil, sozlukYukle, t } from '../src/core/ceviri'
import { compText, parseCircuit, parseCustoms, parseDoc, wireText, writeDoc } from '../src/core/dsl'
import { registry } from '../src/core/registry'
import { runSenaryo } from '../src/core/senaryo'
import { TIP, sozEn, sozTr, tipEn } from '../src/core/ingilizce'
import { rehberEn } from '../src/core/rehber.en'
import { rehber } from '../src/core/rehber'
// @ts-expect-error tür bildirimi olmayan yardımcı betik
import { cikar } from '../scripts/metinler.mjs'
const SOZLUK = readFileSync('src/core/en.txt', 'utf8'), TR = /[çğıöşüÇĞİÖŞÜ]/
beforeAll(() => { kur(); sozlukYukle(SOZLUK) }); afterEach(() => { dil.en = false })

it('kaynaktaki her Türkçe metnin İngilizcesi var', () => {
  dil.en = true
  // Metin olmayanlar: dil çözümleyicilerin kendi sözcükleri, dosya adları, kart kitaplıkları
  const M: Map<string, Set<string>> = cikar('src', ['libspec', 'pyspec', 'mcu/kutuphane', 'rehber', 'agrt', 'font.ts', 'yazitipi', 'core/ingilizce', 'core/ceviri', 'dil/ornek', 'dil/dil'])
  const eksik = [...M].filter(([s]) => TR.test(s) && !/^<!doctype html>|^DevreLab \{\} komut satırı|^# | = \S+ # |#include|\$\{|yield|^iste[gğ]|^Projem|window\.fetch|İPTAL|endüktör|^Uçlu Konnektör$|SIPARIS|PCB sipariş|\(\?:|\[\^|\\p\{|^[a-zçğıöşü]+$/.test(s)).filter(([s]) => { const y = t(s.replaceAll('{}', '7')); return TR.test(y.replace(/Türkçe/g, '')) }).map(([s, f]) => [...f][0] + '\t' + s)
  expect(eksik).toEqual([])
})
it('paketlerin adları ve açıklamaları çevrili', () => {
  dil.en = true; const E: string[] = []
  for (const f of readdirSync('public/paketler').filter(f => f.endsWith('.md'))) for (const m of readFileSync('public/paketler/' + f, 'utf8').matchAll(/^(?:ad|aciklama): (.*)$/gm)) if (TR.test(t(m[1]))) E.push(m[1])
  for (const d of registry.all()) for (const s of [d.ad, d.kat, d.acik, ...Object.values(d.props).map(p => p.ad), ...(d.inputs ?? []).flatMap(i => [i.ad, i.birim ?? ''])]) if (TR.test(t(s))) E.push(d.id + ': ' + s)
  for (const d of registry.all()) for (const k of [...Object.keys(d.props), ...Object.values(d.props).flatMap(p => p.sec ?? []), ...(d.inputs ?? []).map(i => i.k)]) expect(sozTr(sozEn(k)), k).toBe(k)
  expect(E).toEqual([])
})
it('sözlükte yinelenen ya da yer tutucusu bozuk satır yok', () => {
  const G = new Set<string>(); for (const l of SOZLUK.split(/\r?\n/).filter(Boolean)) { const [a, b, ...r] = l.split(' ⇒ '); expect(r, l).toEqual([]); expect(b, l).toBeTruthy(); const k = a.replace(/\s+/g, ' ').trim(); expect(G.has(k), 'yinelenen: ' + k).toBe(false); G.add(k); const n = a.split('{}').length - 1, y = [...b.matchAll(/\{(\d*)\}/g)]; expect(y.length, l).toBeLessThanOrEqual(n); if (y.some(m => m[1])) expect(new Set(y.map(m => m[1] || 'boş')).size, l).toBe(y.length) }
})
it('değişkenli iletiler, sıra değişimi, ondalık ve kullanıcı metni', () => {
  dil.en = true
  expect(t('led1 LED\'inde seri direnç yok.')).toBe('LED led1 has no series resistor.')
  expect(t('kirmizi üzerinden 35 mA geçiyor (önerilen en fazla 20 mA).')).toBe('35 mA is flowing through kirmizi (20 mA recommended maximum).')
  expect(t('VCC yolu r1.1 pedine 0,12 mm (en az 0,25 mm).')).toBe('The VCC trace is 0.12 mm from pad r1.1 (minimum 0.25 mm).')
  expect(t('r1 (Direnç) hiçbir yere bağlı değil.')).toBe('r1 (Resistor) is not connected to anything.')
  expect(t('Seçenekler: kirmizi, yesil')).toBe('Options: red, green')
  expect(t('Bunu mu demek istedin: A0. Pinler: A0, A1')).toBe('Did you mean: A0. Pins: A0, A1')
  expect(t('Ekranda: "Kapat"')).toBe('On the display: "Kapat"')
  expect(t(' · satır 12')).toBe(' · line 12')
  expect(t('Kendi yazdığım metin')).toBe('Kendi yazdığım metin')
  dil.en = false; expect(t('Kaydet')).toBe('Kaydet')
})
const EN = '# Lamp\n\n```circuit\nuno = arduino-uno\nr1 = resistor 220\nled1 = led red\nbz = buzzer type=active\nbb = breadboard\npot = potentiometer value=10k\nuno.13 > r1 > led1 > uno.GND : blue\nuno.5V > bb.top+3\n```\n\n```test\nwait 10ms\nset pot.position 80\ncheck led1 off\ncheck led1 current < 20mA\ncheck no errors\n```\n'
it('İngilizce devre metni Türkçesiyle aynı devreyi verir ve dil seçimine göre yazılır', () => {
  const { doc, diags } = parseDoc(EN); expect(diags).toEqual([]); const c = parseCircuit(doc.devre); expect(c.diags).toEqual([])
  expect(c.comps.map(x => x.type)).toEqual(['arduino-uno', 'direnc', 'led', 'buzzer', 'breadboard', 'potansiyometre']); expect(c.comps[2].props.renk).toBe('kirmizi'); expect(c.comps[3].props.tip).toBe('aktif'); expect(c.wires.at(-1)!.b.p).toBe('ust+3')
  const yaz = () => [compText('led1', 'led', { renk: 'mavi' }, c.defs.get('led1')!), compText('bz', 'buzzer', { tip: 'aktif' }, c.defs.get('bz')!), compText('r1', 'direnc', { deger: 4700, kilif: '0805' }, c.defs.get('r1')!), wireText(c.wires[0])]
  const tr = yaz(); expect(tr).toEqual(['led1 = led mavi', 'bz = buzzer tip=aktif', 'r1 = direnc kilif=0805 deger=4.7k', 'uno.D13 > r1.1 : mavi']); dil.en = true; const en = yaz(); expect(en).toEqual(['led1 = led blue', 'bz = buzzer type=active', 'r1 = resistor package=0805 value=4.7k', 'uno.D13 > r1.1 : blue'])
  const p = (L: string[]) => parseCircuit(L.slice(0, 3).join('\n')); expect(p(en)).toEqual(p(tr))
  const m = writeDoc(doc); expect(m).toContain('```circuit'); expect(m).toContain('## Test'); expect(parseDoc(m).doc).toEqual(doc); dil.en = false; const q = writeDoc(doc); expect(q).toContain('```devre'); expect(parseDoc(q).doc).toEqual(doc)
})
it('İngilizce parça adları çakışmaz; eksik paket İngilizce adla da bulunur', () => {
  const A = [...TIP.values()].flatMap(x => x.split('/')); expect(new Set(A).size).toBe(A.length)
  for (const d of registry.all()) expect(registry.get(tipEn(d.id))?.id, d.id).toBe(d.id); for (const [k] of TIP) expect(registry.get(k)?.id, k).toBe(k)
})
it('İngilizce rehber: örnekler geçerli, Türkçe kalıntı yok', () => {
  dil.en = true; const g = rehberEn(registry.all()); writeFileSync('docs/AI_GUIDE.md', g); expect(g.split('\n').filter(l => TR.test(l))).toEqual([]); expect(g.match(/^## /gm)!.length).toBe(rehber(registry.all()).match(/^## /gm)!.length)
  const d = parseDoc(g.match(/````md\n([\s\S]*?)\n````/)![1]).doc, c = parseCircuit(d.devre); expect(c.diags).toEqual([]); expect(runSenaryo(c, d.kod, d.senaryo).ok).toBe(true)
  const dg: any[] = [], b = [...g.matchAll(/```(board|part)\n([\s\S]*?)```/g)].map(m => (m[1] === 'board' ? 'kart' : 'parca') + '\n' + m[2]); expect(parseCustoms({ ...d, kartlar: b }, dg).length).toBe(2); expect(dg).toEqual([])
})
it('örneklerin iki dili birbirini tutar', () => { const L = (y: string) => JSON.parse(readFileSync(y + 'index.json', 'utf8')), a = L('public/ornekler/'), b = L('public/ornekler/en/'); expect(b.map((x: any) => x.dosya)).toEqual(a.map((x: any) => x.dosya)); for (const x of b) { expect(existsSync('public/ornekler/en/' + x.dosya)).toBe(true); expect(TR.test(x.ad + x.aciklama)).toBe(false) } })
it('iç içe değişkenli iletiler bütünüyle çevrilir', () => { dil.en = true; try { expect(t('s, u gövdesine 5,9 mm giriyor (j 50°, ilk değme j 41°).')).toBe('s goes 5.9 mm into body u (j 50°, first contact j 41°).'); expect(t('kol, eng gövdesine 34 derecede giriyor.')).toBe('kol goes into body eng at 34 degrees.'); expect(t('pcb montaj deliklerinden 2 tanesinin altı boş (en çok 4,0 mm).')).toBe('2 of the mounting holes of pcb have nothing under them (up to 4.0 mm).') } finally { dil.en = false } })
