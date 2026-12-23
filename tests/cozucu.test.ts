import { readdirSync, readFileSync } from 'node:fs'
import { beforeAll, expect, it } from 'vitest'
import { kur } from './util'
import { Solver } from '../src/core/sim/solver'
import { parseCircuit, parseCustoms, parseDoc } from '../src/core/dsl'
import { registry } from '../src/core/registry'
import { World } from '../src/core/sim/world'
beforeAll(kur)
it('seyrek çözücü, rastgele devrelerde yoğun çözücüyle aynı sonucu verir', () => { let sd = 5; const r = () => (sd = Math.imul(sd, 1103515245) + 12345 & 0x7fffffff) / 0x7fffffff; for (let t = 0; t < 150; t++) { const n = 7 + Math.floor(r() * 50), s = new Solver(n); s.clear(1e-10); s.g0(0, 10); for (let k = 0; k < n * 2; k++) { const a = Math.floor(r() * n), b = r() < 0.4 ? 0 : Math.floor(r() * n); if (a !== b) { s.g(a, b, 10 ** (r() * 10 - 8)); if (r() < 0.3) s.src(a, b, r() * 12, 20); if (r() < 0.1) s.gm(a, 0, b, 0, r() * 5) } } if (!s.solve()) continue; const x = s.out.slice(), d = s.diag.slice(); s.yogun(); for (let i = 0; i < n; i++) { expect(Math.abs(x[i] - s.out[i])).toBeLessThan(1e-5 * (1 + Math.abs(s.out[i]))); expect(d[i]).toBe(s.G[i * n + i]) } } })
it('tüm örneklerde her adım yoğun çözücüyle karşılaştırılır', () => { const asil = Solver.prototype.solve; let say = 0, enb = 0; Solver.prototype.solve = function (this: Solver) { const ok = asil.call(this); if (ok && this.n > 6 && say++ < 20000) { const x = this.out.slice(); if (this.yogun()) for (let i = 0; i < this.n; i++) enb = Math.max(enb, Math.abs(x[i] - this.out[i]) / (1 + Math.abs(x[i]))); this.out.set(x) } return ok }; try { for (const f of readdirSync('public/ornekler').filter(f => f.endsWith('.md'))) { const { doc } = parseDoc(readFileSync('public/ornekler/' + f, 'utf8')), w = new World(parseCircuit(doc.devre, registry, parseCustoms(doc)), doc.kod); w.run(200000) } } finally { Solver.prototype.solve = asil } expect(say).toBeGreaterThan(1000); expect(enb).toBeLessThan(1e-6) })
