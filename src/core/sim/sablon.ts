/** Modülün seri iletisi */
import { compileExpr } from '../expr'
type Env = Record<string, number>
export const bayt = (v: number, n: number, le: boolean) => { let q = Math.round(Number.isFinite(v) ? v : 0); const o: number[] = []; for (let i = 0; i < n; i++) { o.push(((q % 256) + 256) % 256); q = Math.floor(q / 256) } return le ? o : o.reverse() }
/** Derece → NMEA'nın ddmm.mmmm biçimi */
const nmea = (v: number, h: number) => { const a = Math.abs(v), d = Math.floor(a), m = ((a - d) * 60).toFixed(4); return String(d).padStart(h, '0') + m.padStart(7, '0') }
/** Seri iletinin şablonu: "metin {ifade:05.2}" ya da onaltılık baytlar "42 4D {pm:2} {toplam:2}" */
export function sablon(s: string): (e: Env) => string {
  const m = s.match(/^"([^]*)"$/)
  if (m) {
    const P = m[1].replace(/\\r/g, '\r').replace(/\\n/g, '\n').split(/(\{[^{}]*\})/).map(q => { const k = q.match(/^\{([^{}]*)\}$/); if (!k) return () => q; if (k[1] === 'nmea') return () => '\u0001'; const [, i, b] = k[1].match(/^(.*?)(?::([\d.]*|enlem|boylam|saat|tarih|KG|DB|AV|var))?$/)!, f = compileExpr(i); if (b === 'KG' || b === 'DB' || b === 'AV') return (e: Env) => { const v = f(e); return b === 'KG' ? v < 0 ? 'S' : 'N' : b === 'DB' ? v < 0 ? 'W' : 'E' : v > 0 ? 'A' : 'V' }; if (b === 'var') return (e: Env) => f(e) ? '' : '\u0002'; if (b === 'enlem') return (e: Env) => nmea(f(e), 2); if (b === 'boylam') return (e: Env) => nmea(f(e), 3)
      if (b === 'saat' || b === 'tarih') return (e: Env) => { const d = new Date(f(e) * 1000), p = (n: number) => String(n).padStart(2, '0'); return b === 'saat' ? p(d.getUTCHours()) + p(d.getUTCMinutes()) + p(d.getUTCSeconds()) : p(d.getUTCDate()) + p(d.getUTCMonth() + 1) + p(d.getUTCFullYear() % 100) }
      const [en, on] = (b ?? '').split('.'); return (e: Env) => { const v = f(e), t = on !== undefined ? v.toFixed(+on) : String(+v.toFixed(3)); return v < 0 && en?.startsWith('0') ? '-' + t.slice(1).padStart(+en - 1, '0') : t.padStart(+(en || 0), en?.startsWith('0') ? '0' : ' ') } })
    return e => { const m = P.map(p => p(e)).join(''); return m.includes('\u0002') ? '' : m.replace(/\$([^\u0001$]*)\u0001/g, (_, g: string) => { let c = 0; for (const q of g) c ^= q.charCodeAt(0); return `$${g}*${c.toString(16).toUpperCase().padStart(2, '0')}` }) }
  }
  const P = s.trim().split(/\s+(?![^{]*\})/).map(q => { if (/^[\da-f]{2}$/i.test(q)) { const v = parseInt(q, 16); return () => [v] } const k = q.match(/^\{(.+?)(?::(\d)(k?))?\}$/); if (!k) throw Error(`beklenmeyen "${q}"`); const n = +(k[2] ?? 1); if (k[1] === 'toplam') return (_: Env, o: number[]) => bayt(o.reduce((a, b) => a + b, 0), n, !!k[3]); if (k[1] === 'tumler') return (_: Env, o: number[]) => [(256 - o.slice(1).reduce((a, b) => a + b, 0) % 256) & 255]; const f = compileExpr(k[1]); return (e: Env) => bayt(f(e), n, !!k[3]) })
  return e => { const o: number[] = []; for (const p of P) o.push(...p(e, o)); return String.fromCharCode(...o) }
}
