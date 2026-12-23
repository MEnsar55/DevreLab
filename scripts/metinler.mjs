// Kaynaktaki Türkçe metinleri çıkarır. Şablondaki değişkenler {} olur; JSX'te yan yana duran metin ve değerler tek metin sayılır.
import { parseSync } from 'vite'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
const dosyalar = k => readdirSync(k, { withFileTypes: true }).flatMap(e => e.isDirectory() ? dosyalar(path.join(k, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(k, e.name)] : [])
export function cikar(kok = 'src', haric = []) {
  const M = new Map()
  for (const f of dosyalar(kok)) {
    const ad = f.replace(/\\/g, '/'); if (haric.some(h => ad.includes(h))) continue
    const r = parseSync(f, readFileSync(f, 'utf8')); if (r.errors.length) throw Error(f + ': ' + r.errors[0].message)
    const ek = s => { const q = s.replace(/\s+/g, ' ').trim(); if (/\p{L}{2}/u.test(q.replace(/\{\}/g, ''))) (M.get(q) ?? M.set(q, new Set()).get(q)).add(ad) }
    const jsx = L => { let b = ''; const bit = () => { ek(b); b = '' }; for (const c of L) { if (c.type === 'JSXText') { const t = c.value; b += /\n/.test(t) ? t.split('\n').map((s, i, a) => (i ? s.trimStart() : s)).map((s, i, a) => i < a.length - 1 ? s.trimEnd() : s).filter(Boolean).join(' ') : t } else if (c.type === 'JSXExpressionContainer' && c.expression.type !== 'JSXEmptyExpression') { const e = c.expression; if (e.type === 'Literal' && typeof e.value === 'string') b += e.value; else if (e.type === 'TemplateLiteral') b += e.quasis.map(q => q.value.cooked).join('{}'); else b += '{}' } else bit() } bit() }
    const gez = (n, ust) => {
      if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach(x => gez(x, ust)); if (!n.type) return
      if (n.type === 'ImportDeclaration' || n.type === 'TSLiteralType' || (n.type.startsWith('TS') && !/TSAsExpression|TSNonNull|TSSatisfies/.test(n.type))) return
      if (n.type === 'Literal' && typeof n.value === 'string') ek(n.value)
      if (n.type === 'TemplateLiteral') ek(n.quasis.map(q => q.value.cooked).join('{}'))
      if (n.type === 'JSXElement' || n.type === 'JSXFragment') jsx(n.children)
      for (const k in n) if (k !== 'type' && k !== 'start' && k !== 'end') gez(n[k], n)
    }; gez(r.program)
  }
  return M
}
if (process.argv[1]?.endsWith('metinler.mjs')) { const M = cikar(); for (const [k, v] of M) console.log([...v].map(x => x.replace('src/', '')).join(',') + '\t' + k) }
