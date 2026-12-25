import { beforeAll, expect, it } from 'vitest'
import { kur } from './util'
import { parseCircuit } from '../src/core/dsl'
import { stlOku, stlYaz } from '../src/core/sistem/ag3'
import { Agac, sistemDenetle } from '../src/core/sistem/carpisma'
import { sistemCoz } from '../src/core/sistem/sistem'
beforeAll(kur)
/** Eğri yüzeyli, ince üçgenli kabuk: iç ve dış silindir */
const N = 500, M = 50, kabuk = (R: number[]) => { const o = new Float32Array(N * M * 4 * 9); let k = 0; for (const r of R) for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const p = (a: number, b: number) => [Math.cos(a / N * 2 * Math.PI) * r, Math.sin(a / N * 2 * Math.PI) * r, b * 4]; for (const [a, b] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]]) { o.set(p(a, b), k); k += 3 } } return new Agac(stlOku(stlYaz([o]).buffer as ArrayBuffer)) }
const dene = (ad: string, g: number[], h: number[], ek = '') => { const t0 = performance.now(), A = kabuk(g), B = kabuk(h), t1 = performance.now(), c = parseCircuit('a = servo\nb = vana\nd = lm2596 kablolu\ne = as5600 kablolu'), S = sistemCoz(`govde g dosya=g.stl\ngovde h dosya=h.stl\neklem e govde=g bagli=h eksen=0,0,1 aci=0..120${ek}\na @ g 0,0,20\nb @ g 0,0,80\nd @ h 20,0,150\ne @ h -30,0,150`, c), r = sistemDenetle(S, c, null, new Map([['g', A], ['h', B]])), t2 = performance.now(); console.log(`HIZ ${ad}: ${r.sayi.ucgen} üçgen, okuma ${Math.round(t1 - t0)} ms, denetim ${Math.round(t2 - t1)} ms, ${r.sayi.poz} duruş, ${JSON.stringify(r.tarama)}`); return { r, ms: t2 - t1 } }
it('200 bin üçgen: iç içe dönen iki kabuk (1 mm boşluk) temiz', () => { const { r, ms } = dene('1 mm', [60, 57], [56, 53]); expect(r.sayi.ucgen).toBe(200000); expect(r.diags.filter(d => d.sev !== 'bilgi' && d.kod !== 'SISTEM_DELIK')).toEqual([]); expect(r.tarama.tam).toBe(true); expect(ms).toBeLessThan(15000) }, 40000)
it('200 bin üçgen: tam üst üste iki kabuk çarpışma sayılır, süre patlamaz', () => { const { r, ms } = dene('üst üste', [60, 57], [59, 56]); expect(r.diags.map(d => d.kod)).toContain('SISTEM_GOVDELER'); expect(ms).toBeLessThan(25000) }, 60000)
