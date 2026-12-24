import { beforeAll, expect, it } from 'vitest'
import { kur } from './util'
import { parseCircuit } from '../src/core/dsl'
import { stlOku, stlYaz } from '../src/core/sistem/ag3'
import { Agac, sistemDenetle } from '../src/core/sistem/carpisma'
import { sistemCoz } from '../src/core/sistem/sistem'
beforeAll(kur)
it('200 bin üçgenli gövde ve hareketli eklem makul sürede denetlenir', () => {
  // eğri yüzeyli, ince üçgenli kabuk: iç ve dış silindir
  const N = 500, M = 100, o = new Float32Array(N * M * 4 * 9); let k = 0; for (const r of [60, 57]) for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const p = (a: number, b: number) => [Math.cos(a / N * 2 * Math.PI) * r, Math.sin(a / N * 2 * Math.PI) * r, b * 2]; for (const [a, b] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]]) { o.set(p(a, b), k); k += 3 } }
  const t0 = performance.now(), t = stlOku(stlYaz([o]).buffer as ArrayBuffer), ag = new Agac(t), t1 = performance.now(), c = parseCircuit('a = servo\nb = vana\nd = lm2596 kablolu\ne = as5600 kablolu'), S = sistemCoz('govde g dosya=g.stl\ngovde h dosya=h.stl\neklem e govde=g bagli=h eksen=0,0,1 aci=0..120\na @ g 0,0,20\nb @ g 0,0,80\nd @ h 20,0,150\ne @ h -30,0,150', c), r = sistemDenetle(S, c, null, new Map([['g', ag], ['h', ag]])), t2 = performance.now()
  console.log(`${t.length / 9} üçgen: okuma ${Math.round(t1 - t0)} ms, denetim ${Math.round(t2 - t1)} ms (${r.sayi.poz} açı)`); expect(r.sayi.ucgen).toBe(400000); expect(r.diags.filter(d => d.sev === 'hata')).toEqual([]); expect(t2 - t0).toBeLessThan(15000)
}, 30000)
