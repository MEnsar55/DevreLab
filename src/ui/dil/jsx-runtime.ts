// React'in JSX işlevlerinin önündeki ince katman: İngilizce seçiliyken ekrana çıkacak metni çevirir.
// Kullanıcının kendi yazdıkları çevrilmez: <pre>, <code>, <textarea> ve translate="no" (SVG'de data-ham) verilen öğeler atlanır.
import * as R from 'react/jsx-runtime'
import { dil, t } from '../../core/ceviri'
export { Fragment } from 'react/jsx-runtime'
export type { JSX } from 'react/jsx-runtime'
const HAM = new Set(['pre', 'code', 'textarea', 'style', 'kbd']), OZ = ['title', 'placeholder', 'aria-label', 'label']
/** Yan yana duran metin ve sayılar tek metin olarak çevrilir: ["satır ", 3] → "line 3" */
function cocuk(c: any): any {
  if (typeof c === 'string') return t(c); if (!Array.isArray(c)) return c
  let o: any[] | null = null; for (let i = 0; i < c.length; i++) {
    if (typeof c[i] !== 'string' && typeof c[i] !== 'number') continue
    let j = i, s = ''; const bos: number[] = []; for (; j < c.length; j++) { const x = c[j]; if (typeof x === 'string' || typeof x === 'number') s += x; else if (x === null || x === undefined || typeof x === 'boolean') bos.push(j); else break }
    const y = t(s); if (y !== s) { o ??= [...c]; for (let k = i; k < j; k++) o[k] = k === i ? y : null } i = j
  } return o ?? c
}
export function cevir(tur: any, p: any): any {
  if (!dil.en || !p || (typeof tur !== 'string' && tur !== R.Fragment) || p.translate === 'no' || p['data-ham']) return p
  let q = p; for (const k of OZ) if (typeof p[k] === 'string') { const y = t(p[k]); if (y !== p[k]) q = { ...q, [k]: y } }
  if (p.children !== undefined && !HAM.has(tur)) { const y = cocuk(p.children); if (y !== p.children) q = { ...q, children: y } }
  return q
}
export const jsx: typeof R.jsx = (a, p, k) => R.jsx(a, cevir(a, p), k)
export const jsxs: typeof R.jsxs = (a, p, k) => R.jsxs(a, cevir(a, p), k)
