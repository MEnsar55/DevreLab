/** STEP çıktısı: her kenar tam iki yüzde ve ters yönde kullanılır, silindirler gerçek silindir olur, boşluk ve ayrı parça doğru yazılır */
import { describe, expect, it } from 'vitest'
import { katiYap } from '../src/core/sistem/kati'
import { HAZIR } from '../src/core/sistem/kutula'
import { stepYaz } from '../src/core/sistem/step'
const yap = async (m: string) => { const k = await katiYap('a', { metin: { a: m }, sade: 0.01 }); return stepYaz([{ ad: "Gövde 'a'", tri: k.tri, kose: k.kose }]) }, say = (s: string, k: string) => s.split(k).length - 1
function saglam(s: string) {
  const kul = new Map<string, number[]>(), var_ = new Set<string>(), ist: string[] = []; for (const l of s.split('\n')) { const m = l.match(/^#(\d+)=(.*);$/); if (!m) continue; for (const r of m[2].matchAll(/#(\d+)/g)) if (!var_.has(r[1])) ist.push(r[1]); var_.add(m[1]); const o = m[2].match(/^ORIENTED_EDGE\('',\*,\*,#(\d+),\.(T|F)\.\)/); if (o) kul.set(o[1], [...(kul.get(o[1]) ?? []), o[2] === 'T' ? 1 : -1]) }
  expect(ist, 'tanımsız başvuru').toEqual([]); expect(/NaN|Infinity|undefined/.test(s)).toBe(false); expect([...kul].filter(([, v]) => v.length !== 2 || v[0] + v[1]).length, 'eşleşmeyen kenar').toBe(0); expect(kul.size).toBe(say(s, 'EDGE_CURVE('))
}
describe('STEP', () => {
  for (const [ad, m, yuz, sil] of [['küp', 'kutu 20,30,10', 6, 0], ['silindir', 'silindir 20,30', 3, 1], ['boru', 'boru 20,10,15', 4, 2], ['yuvarlak köşeli kutu', 'kutu 40,30,20 yuvarla=5', 10, 4], ['delik', 'kutu 40,30,10\ndelik 6', 7, 1], ['yarık', 'kutu 40,30,5\nyarik 20,6', 10, 2]] as const) it(ad, async () => { const s = await yap(m); saglam(s); expect(say(s, 'ADVANCED_FACE(')).toBe(yuz); expect(say(s, 'CYLINDRICAL_SURFACE(')).toBe(sil); expect(say(s, 'MANIFOLD_SOLID_BREP(')).toBe(1); expect(s).toContain("'G\\X2\\00F6\\X0\\vde ''a'''") })
  it('kapalı boşluk ve ayrı parçalar', async () => { const b = await yap('kutu 30,30,30 kalinlik=2'); saglam(b); expect(say(b, 'BREP_WITH_VOIDS(')).toBe(1); const p = await yap('kutu 10,10,10\nkutu 10,10,10 @ 30,0,0'); saglam(p); expect(say(p, 'MANIFOLD_SOLID_BREP(')).toBe(2) })
  it('oyma yazılı levha: üst yüzün dış kenarı yazıya bağlanmaz', async () => { for (const x of [9, -9, 0, 13.3]) { const s = await yap(`kutu 76,26,6 yuvarla=3\n- yazi "0.3" boy=5 kalin=0.8 h=0.6 yuz=ust @ ${x},-7`); saglam(s); const E = new Map([...s.matchAll(/#(\d+)=(.*);/g)].map(m => [m[1], m[2]])), ust = [...E.values()].filter(v => v.startsWith('FACE_OUTER_BOUND')).map(v => E.get(v.match(/#(\d+)/)![1])!.split('#').length - 1); expect(ust.filter(n => n === 8).length, 'üst ve alt yüzün dış halkası 8 kenar').toBeGreaterThanOrEqual(2) } })
  it('kendine tam bir noktada değen gövdeler de yazılır', async () => { for (const m of ["altigen 31.7,16.2 n=6\n- gecis 10.4,15.7,5,17.7,6.2 yuvarla=1.5,0.6 yuz=on @ 4.5,-8\nkutu 14.9,16,24.3 dip=2 don=6.9,14.4,75.3 @ 12.5,-6.8,0.7", "kutu 49.9,65.2,15.8 kalinlik=2.1 acik=yok\n- kutu 5.6,7.2,2.3 @ -8.9,11.7,6.5 don=32.2,23.6,80.9\n- gecis 14.7,20.4,12,5.7,15.7 yuvarla=3.2,1.5 yuz=ust @ -0.7,-1.7\nkutu 13.8,14.9,18.4 dip=1.8 don=75.5,9.2,59 @ 0.7,3.7,2.1"]) saglam(await yap(m)) })
  it('bütün hazır gövdeler sağlam; dosya makul boyda', async () => { for (const h of HAZIR) { const s = await yap(h.metin); saglam(s); expect(s.length, h.ad).toBeLessThan(4e6) } }, 30000)
})
