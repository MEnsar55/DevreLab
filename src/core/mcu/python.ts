// Python 3 / MicroPython alt kümesi → JavaScript üreteçleri. Çalışma ortamı: pyrt.ts
import type { BoardInfo, Diag } from '../types'
import { suggest } from '../dsl'
import { CodeError } from './lexer'
import type { Compiled, PinUse } from './codegen'
import { MODULLER, YERLESIK } from './pyspec'
interface Tk { t: 'id' | 'kw' | 'num' | 'str' | 'op' | 'nl' | 'in' | 'out' | 'eof'; v: string; n: number; f?: boolean; b?: boolean }
type N = { e: string; n: number; [k: string]: any }
const KW = new Set('False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield'.split(' '))
const OPS = ['**=', '//=', '>>=', '<<=', '...', '**', '//', '>>', '<<', '<=', '>=', '==', '!=', '->', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', ':=', '@=']
const fail = (m: string, n: number, c?: string): never => { throw new CodeError(m, n, c) }
const ESC: Record<string, string> = { n: '\n', t: '\t', r: '\r', '0': '\0', a: '\x07', b: '\b', f: '\f', v: '\v' }
function lex(src: string, line = 1, inline = false): Tk[] {
  const o: Tk[] = [], s = src.replace(/\r\n?/g, '\n').replace(/\t/g, '    '), ind = [0]; let i = 0, par: { c: string; n: number }[] = [], bol = !inline
  const push = (t: Tk['t'], v: string, x = {}) => o.push({ t, v, n: line, ...x })
  while (i < s.length) {
    if (bol) { let k = i; while (s[k] === ' ') k++; if (s[k] === '\n') { i = k + 1; line++; continue } if (s[k] === '#') { while (k < s.length && s[k] !== '\n') k++; i = k + 1; line++; continue } if (k >= s.length) break
      const w = k - i; i = k; bol = false; if (w > ind.at(-1)!) { ind.push(w); push('in', '') } else { while (w < ind.at(-1)!) { ind.pop(); push('out', '') } if (w !== ind.at(-1)) fail('Girinti (satır başı boşluğu) önceki satırlarla uyuşmuyor.', line, 'Aynı bloktaki satırlar aynı sayıda boşlukla başlamalı (4 boşluk).') } }
    const c = s[i]
    if (c === '\n') { if (!par.length && !inline) { push('nl', ''); bol = true } line++; i++; continue }
    if (c === ' ' || c === '\u00a0') { i++; continue } if (c === '#') { while (i < s.length && s[i] !== '\n') i++; continue }
    if (c === '\\' && s[i + 1] === '\n') { i += 2; line++; continue }
    const m = s.slice(i, i + 5).match(/^([rRbBfFuU]{0,2})("""|'''|"|')/)
    if (m) {
      const pre = m[1].toLowerCase(), q = m[2], n0 = line, raw = pre.includes('r'); let j = i + m[0].length, v = ''
      for (;;) { if (j >= s.length || (q.length === 1 && s[j] === '\n')) fail('Metin kapanmamış, tırnak eksik.', n0); if (s.startsWith(q, j)) break; if (s[j] === '\\') { const d = s[j + 1]; if (raw) { v += '\\' + d; if (d === '\n') line++; j += 2; continue } if (d === '\n') { line++; j += 2; continue } let h; if (d === 'x' && (h = s.slice(j + 2).match(/^[\da-fA-F]{2}/))) { v += String.fromCharCode(parseInt(h[0], 16)); j += 4; continue } if (d === 'u' && (h = s.slice(j + 2).match(/^[\da-fA-F]{4}/))) { v += String.fromCharCode(parseInt(h[0], 16)); j += 6; continue } v += ESC[d] ?? (d === '\\' || d === '"' || d === "'" ? d : '\\' + d); j += 2; continue } if (s[j] === '\n') line++; v += s[j++] }
      i = j + q.length; o.push({ t: 'str', v, n: n0, f: pre.includes('f'), b: pre.includes('b') }); continue
    }
    if (/\d/.test(c) || (c === '.' && /\d/.test(s[i + 1] ?? ''))) { const q = s.slice(i).match(/^(0[xX][\da-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\d[\d_]*\.?[\d_]*|\.\d+)(?:[eE][+-]?\d+)?)/)!; i += q[0].length; push('num', q[0].replace(/_/g, '')); continue }
    if (/[\p{L}_]/u.test(c)) { const q = s.slice(i).match(/^[\p{L}_][\p{L}\p{N}_]*/u)![0]; i += q.length; push(KW.has(q) ? 'kw' : 'id', q); continue }
    const op = OPS.find(x => s.startsWith(x, i)) ?? c; if (!/[-+*/%=<>!&|^~:;,.()[\]{}@]/.test(c)) fail(`Beklenmeyen karakter: ${c}`, line, /[“”‘’]/.test(c) ? 'Kopyalarken tırnaklar bozulmuş; düz tırnak kullan.' : undefined)
    if ('([{'.includes(op)) par.push({ c: op, n: line }); else if (')]}'.includes(op) && op.length === 1) { const p = par.pop(); if (!p || '([{'.indexOf(p.c) !== ')]}'.indexOf(op)) fail(`Fazladan ya da yanlış "${op}".`, line) }
    i += op.length; push('op', op)
  }
  if (par.length) fail(`Açılan "${par[0].c}" kapatılmamış.`, par[0].n)
  if (!inline) { if (o.length && o.at(-1)!.t !== 'nl') push('nl', ''); while (ind.length > 1) { ind.pop(); push('out', '') } } push('eof', ''); return o
}
const BIN: Record<string, [number, string]> = { '|': [1, 'or'], '^': [2, 'xor'], '&': [3, 'and'], '<<': [4, 'shl'], '>>': [4, 'shr'], '+': [5, 'add'], '-': [5, 'sub'], '*': [6, 'mul'], '/': [6, 'div'], '//': [6, 'fdiv'], '%': [6, 'mod'], '@': [6, 'mat'] }
function parse(tk: Tk[]) {
  let p = 0; const cur = () => tk[p], is = (v: string) => (tk[p].t === 'op' || tk[p].t === 'kw') && tk[p].v === v, eat = (v: string) => is(v) ? (p++, true) : false
  const ad = (t: Tk) => t.t === 'eof' ? 'dosyanın sonu' : t.t === 'nl' ? 'satır sonu' : t.t === 'in' ? 'fazladan girinti' : t.t === 'out' ? 'blok sonu' : `"${t.v}"`
  const need = (v: string) => { if (!eat(v)) fail(`"${v}" bekleniyordu, ${ad(cur())} bulundu.`, cur().n) }
  const colon = (w: string) => { if (is('=')) fail(`Koşulda = kullanılamaz.`, cur().n, 'Karşılaştırma için == yaz.'); if (!eat(':')) fail(`${w} satırının sonunda iki nokta (:) eksik.`, tk[p - 1].n) }
  const id = (w = 'ad') => { const t = cur(); if (t.t !== 'id') fail(`Burada bir ${w} bekleniyordu, ${ad(t)} bulundu.`, t.n); p++; return t.v }
  const block = (w: string): N[] => { colon(w); if (cur().t !== 'nl') return simple(); p++; if (cur().t !== 'in') fail(`${w} satırından sonra girintili blok gelmeli.`, cur().n, 'Alt satırı 4 boşluk içeriden başlat; boş bırakmak için pass yaz.'); p++; const b: N[] = []; while (cur().t !== 'out') { if (cur().t === 'eof') break; b.push(...stmt()) } if (cur().t === 'out') p++; return b }
  const simple = (): N[] => { const o = [small()]; while (eat(';')) { if (cur().t === 'nl') break; o.push(small()) } if (cur().t !== 'nl' && cur().t !== 'eof') { const t = cur(); fail(t.t === 'str' && tk[p - 1].v === 'print' ? 'print parantezle yazılır.' : `Satır anlaşılamadı: ${ad(t)} beklenmiyordu.`, t.n, tk[p - 1].v === 'print' ? 'print("...") yaz.' : undefined) } if (cur().t === 'nl') p++; return o }
  function stmt(): N[] {
    const t = cur(), n = t.n; if (t.t === 'in') fail('Beklenmeyen girinti.', n, 'Satır başındaki fazladan boşlukları sil.')
    if (is('@')) { p++; const d = expr(); if (cur().t === 'nl') p++; const [f] = stmt(); if (f.e !== 'def' && f.e !== 'class') fail('@ satırından sonra def gelmeli.', n); (f.deco ??= []).unshift(d); return [f] }
    if (t.t === 'kw') switch (t.v) {
      case 'if': { p++; const c = named(), a = block('if'), r: N = { e: 'if', n, c, a, b: null }; let q = r; while (is('elif')) { const k = cur().n; p++; const x: N = { e: 'if', n: k, c: named(), a: null, b: null }; x.a = block('elif'); q.b = [x]; q = x } if (eat('else')) q.b = block('else'); return [r] }
      case 'while': { p++; const c = named(), b = block('while'); return [{ e: 'while', n, c, b, z: eat('else') ? block('else') : null }] }
      case 'for': { p++; const v = target(); need('in'); const x = exprList(), b = block('for'); return [{ e: 'for', n, v, x, b, z: eat('else') ? block('else') : null }] }
      case 'def': { p++; const nm = id('işlev adı'); need('('); const ps = params(')'); need(')'); if (eat('->')) expr(); return [{ e: 'def', n, nm, ps, b: block('def') }] }
      case 'class': { p++; const nm = id('sınıf adı'), bs: N[] = []; if (eat('(')) { while (!is(')')) { bs.push(expr()); if (!eat(',')) break } need(')') } return [{ e: 'class', n, nm, bs, b: block('class') }] }
      case 'try': { p++; const b = block('try'), h: any[] = []; let z = null, f = null; while (is('except')) { const k = cur().n; p++; let x = null, as = null; if (!is(':')) { x = expr(); if (eat('as')) as = id() } h.push({ x, as, n: k, b: block('except') }) } if (eat('else')) z = block('else'); if (eat('finally')) f = block('finally'); if (!h.length && !f) fail('try için except veya finally gerekli.', n); return [{ e: 'try', n, b, h, z, f }] }
      case 'with': { p++; const it: any[] = []; do { const x = expr(); it.push({ x, as: eat('as') ? target1() : null }) } while (eat(',')); return [{ e: 'with', n, it, b: block('with') }] }
      case 'async': case 'await': case 'yield': fail(`${t.v} desteklenmiyor.`, n)
      case 'else': case 'elif': fail(`${t.v} için eşleşen if yok.`, n, 'Girintiyi denetle; if ile aynı hizada olmalı.')
    }
    return simple()
  }
  const modn = () => { let s = id('modül adı'); while (eat('.')) s += '.' + id(); return s }
  function small(): N {
    const t = cur(), n = t.n
    if (t.t === 'kw') switch (t.v) {
      case 'pass': p++; return { e: 'pass', n }; case 'break': p++; return { e: 'break', n }; case 'continue': p++; return { e: 'continue', n }
      case 'return': { p++; return { e: 'return', n, x: cur().t === 'nl' || is(';') ? null : exprList() } }
      case 'global': case 'nonlocal': { p++; const v = [id()]; while (eat(',')) v.push(id()); return { e: t.v, n, v } }
      case 'del': { p++; const v = [post()]; while (eat(',')) v.push(post()); return { e: 'del', n, v } }
      case 'assert': { p++; const c = expr(); return { e: 'assert', n, c, m: eat(',') ? expr() : null } }
      case 'raise': { p++; if (cur().t === 'nl') return { e: 'raise', n, x: null }; const x = expr(); if (eat('from')) expr(); return { e: 'raise', n, x } }
      case 'import': { p++; const v: any[] = []; do { const m = modn(); v.push({ m, as: eat('as') ? id() : null }) } while (eat(',')); return { e: 'import', n, v } }
      case 'from': { p++; const m = modn(); need('import'); if (eat('*')) return { e: 'from', n, m, all: true, v: [] }; const par = eat('('), v: any[] = []; do { if (is(')')) break; const k = id(); v.push({ k, as: eat('as') ? id() : k }) } while (eat(',')); if (par) need(')'); return { e: 'from', n, m, v } }
    }
    const x = exprList(); if (eat(':')) { expr(); if (!eat('=')) return { e: 'pass', n }; return { e: 'asg', n, t: [chk(x)], x: exprList() } }
    if (is('=')) { const ts = [chk(x)]; let v!: N; while (eat('=')) { v = exprList(); if (is('=')) ts.push(chk(v)) } return { e: 'asg', n, t: ts, x: v } }
    const a = cur(); if (a.t === 'op' && /^(\*\*|\/\/|>>|<<|[-+*/%&|^@])=$/.test(a.v)) { p++; return { e: 'aug', n, op: a.v.slice(0, -1), t: chk(x), x: exprList() } }
    return { e: 'ex', n, x }
  }
  const chk = (x: N): N => { if (x.e === 'tup' || x.e === 'list') { x.it.forEach(chk); return x } if (['id', 'attr', 'idx', 'star'].includes(x.e)) return x; return fail('Bu ifadeye değer atanamaz.', x.n, x.e === 'cmp' ? 'Karşılaştırma için == kullan.' : undefined) }
  const target1 = (): N => is('(') || is('[') ? chk(atom()) : is('*') ? (p++, { e: 'star', n: cur().n, x: post() }) : chk(post())
  const target = (): N => { const a = target1(); if (!is(',')) return a; const it = [a]; while (eat(',')) { if (is('in') || is('=')) break; it.push(target1()) } return { e: 'tup', n: a.n, it } }
  function params(end: string): any[] { const o: any[] = []; let d = false; while (!is(end)) { if (eat('*')) { if (eat(',')) continue; o.push({ n: id(), k: '*' }); if (!is(end) && !end.startsWith(':')) if (eat(':')) expr() } else if (eat('**')) o.push({ n: id(), k: '**' }); else if (eat('/')) { /* yalnız konumsal */ } else { const n = id('parametre adı'); if (end === ')' && eat(':')) expr(); const v = eat('=') ? expr() : null; if (v) d = true; else if (d && !o.some(q => q.k === '*')) fail('Varsayılan değerli parametreden sonra değersiz parametre gelemez.', cur().n); o.push({ n, k: '', d: v }) } if (!eat(',')) break } return o }
  // ifadeler
  const exprList = (): N => { const n = cur().n, a = starE(); if (!is(',')) return a; const it = [a]; while (eat(',')) { if (cur().t === 'nl' || is('=') || is(')') || is(':') || is(']')) break; it.push(starE()) } return { e: 'tup', n, it } }
  const starE = (): N => { const n = cur().n; return eat('*') ? { e: 'star', n, x: bin(0) } : named() }
  const named = (): N => { const x = expr(); if (is(':=')) { const n = cur().n; p++; if (x.e !== 'id') fail(':= solunda değişken adı olmalı.', n); return { e: 'wal', n, v: x.v, x: expr() } } return x }
  function expr(): N { const n = cur().n; if (eat('lambda')) { const ps = params(':'); need(':'); return { e: 'lam', n, ps, x: expr() } } const a = or(); if (is('if')) { p++; const c = or(); if (!eat('else')) fail('Tek satırlık if ifadesinde else gerekli.', n); return { e: 'tern', n, c, a, b: expr() } } return a }
  const or = (): N => { let a = and(); while (is('or')) { const n = cur().n; p++; a = { e: 'bool', n, op: 'or', a, b: and() } } return a }
  const and = (): N => { let a = not(); while (is('and')) { const n = cur().n; p++; a = { e: 'bool', n, op: 'and', a, b: not() } } return a }
  const not = (): N => { const n = cur().n; return eat('not') ? { e: 'not', n, x: not() } : cmp() }
  const cmp = (): N => { const n = cur().n, a = bin(0), r: any[] = []; for (;;) { let op = ''; if (cur().t === 'op' && ['<', '>', '<=', '>=', '==', '!='].includes(cur().v)) op = tk[p++].v; else if (eat('in')) op = 'in'; else if (is('not') && tk[p + 1].v === 'in') { p += 2; op = 'not in' } else if (eat('is')) op = eat('not') ? 'is not' : 'is'; else break; r.push([op, bin(0)]) } return r.length ? { e: 'cmp', n, a, r } : a }
  const bin = (m: number): N => { let a = un(); for (;;) { const t = cur(), q = t.t === 'op' && Object.hasOwn(BIN, t.v) ? BIN[t.v] : null; if (!q || q[0] <= m) return a; p++; a = { e: 'bin', n: t.n, op: q[1], a, b: bin(q[0]) } } }
  const un = (): N => { const t = cur(); if (t.t === 'op' && '-+~'.includes(t.v) && t.v.length === 1) { p++; return { e: 'un', n: t.n, op: t.v, x: un() } } const a = post(); if (eat('**')) return { e: 'bin', n: t.n, op: 'pow', a, b: un() }; return a }
  function post(): N { let x = atom(); for (;;) { const n = cur().n; if (eat('.')) x = { e: 'attr', n, o: x, k: id() }; else if (eat('(')) { const a: N[] = [], kw: any[] = []; while (!is(')')) { const m = cur().n; if (eat('*')) a.push({ e: 'star', n: m, x: expr() }); else if (eat('**')) kw.push([null, expr()]); else if (cur().t === 'id' && tk[p + 1].v === '=' && tk[p + 1].t === 'op') { const k = id(); p++; kw.push([k, expr()]) } else { const e = named(); a.push(is('for') ? comp(e, 'gen') : e) } if (!eat(',')) break } need(')'); x = { e: 'call', n, f: x, a, kw } } else if (eat('[')) { const it: N[] = []; let tup = false; do { if (is(']')) break; it.push(slice()); if (is(',')) tup = true } while (eat(',')); need(']'); x = { e: 'idx', n, o: x, k: tup ? { e: 'tup', n, it } : it[0] ?? fail('Köşeli parantez boş.', n) } } else return x } }
  const slice = (): N => { const n = cur().n; let a: N | null = null, b: N | null = null, c: N | null = null; if (!is(':')) a = expr(); if (!is(':')) return a!; p++; if (!is(']') && !is(':') && !is(',')) b = expr(); if (eat(':') && !is(']') && !is(',')) c = expr(); return { e: 'slice', n, a, b, c } }
  const comp = (x: N, k: string, v?: N): N => { const n = cur().n, g: any[] = []; while (eat('for')) { const t = target(); need('in'); const it = or(), c: N[] = []; while (eat('if')) c.push(or()); g.push({ t, it, c }) } return { e: 'comp', n, k, x, v, g } }
  function atom(): N {
    const t = cur(), n = t.n; p++
    if (t.t === 'num') { const s = t.v; if (/^0[xXbBoO]/.test(s)) return { e: 'num', n, v: Number(s), f: false }; return { e: 'num', n, v: Number(s), f: /[.eE]/.test(s) } }
    if (t.t === 'str') { const P: any[] = []; if (t.b) return { e: 'bytes', n, v: t.v }; let q: Tk | null = t; while (q) { if (q.f) P.push(...fstr(q.v, q.n)); else P.push(q.v); q = cur().t === 'str' ? tk[p++] : null } return P.every(x => typeof x === 'string') ? { e: 'str', n, v: P.join('') } : { e: 'fstr', n, P } }
    if (t.t === 'id') return { e: 'id', n, v: t.v }
    if (t.t === 'kw') { if (t.v === 'True' || t.v === 'False') return { e: 'tf', n, v: t.v === 'True' }; if (t.v === 'None') return { e: 'none', n }; if (t.v === 'await' || t.v === 'yield') fail(`${t.v} desteklenmiyor.`, n) }
    if (t.v === '(') { if (eat(')')) return { e: 'tup', n, it: [] }; const a = starE(); if (is('for')) { const c = comp(a, 'gen'); need(')'); return c } if (is(',')) { const it = [a]; while (eat(',')) { if (is(')')) break; it.push(starE()) } need(')'); return { e: 'tup', n, it } } need(')'); return { ...a, par: true } }
    if (t.v === '[') { if (eat(']')) return { e: 'list', n, it: [] }; const a = starE(); if (is('for')) { const c = comp(a, 'list'); need(']'); return c } const it = [a]; while (eat(',')) { if (is(']')) break; it.push(starE()) } need(']'); return { e: 'list', n, it } }
    if (t.v === '{') { if (eat('}')) return { e: 'dict', n, it: [] }; if (eat('**')) { const it: any[] = [[null, bin(0)]]; while (eat(',')) { if (is('}')) break; if (eat('**')) it.push([null, bin(0)]); else { const k = expr(); need(':'); it.push([k, expr()]) } } need('}'); return { e: 'dict', n, it } } const a = starE(); if (eat(':')) { const v = expr(); if (is('for')) { const c = comp(a, 'dict', v); need('}'); return c } const it: any[] = [[a, v]]; while (eat(',')) { if (is('}')) break; if (eat('**')) { it.push([null, bin(0)]); continue } const k = expr(); need(':'); it.push([k, expr()]) } need('}'); return { e: 'dict', n, it } } if (is('for')) { const c = comp(a, 'set'); need('}'); return c } const it = [a]; while (eat(',')) { if (is('}')) break; it.push(starE()) } need('}'); return { e: 'set', n, it } }
    return fail(t.t === 'op' && t.v === '=' ? 'Burada = beklenmiyordu.' : `İfade bekleniyordu, ${ad(t)} bulundu.`, n, t.t === 'op' && t.v === '=' ? 'Karşılaştırma için == yaz.' : undefined)
  }
  const prog: N[] = []; while (cur().t !== 'eof') { if (cur().t === 'nl') { p++; continue } prog.push(...stmt()) } return { prog, expr: exprList }
}
function fstr(s: string, n: number): any[] {
  const o: any[] = []; let i = 0, t = ''
  while (i < s.length) { const c = s[i]; if (c === '{') { if (s[i + 1] === '{') { t += '{'; i += 2; continue } let d = 1, j = i + 1, q = ''; for (; j < s.length && d; j++) { const k = s[j]; if (q) { if (k === q) q = '' } else if (k === '"' || k === "'") q = k; else if ('([{'.includes(k)) d++; else if (')]}'.includes(k)) d-- } if (d) fail('f-string içinde } eksik.', n); const ic = s.slice(i + 1, j - 1); let e = ic.length, dd = 0, qq = ''; for (let k = 0; k < ic.length; k++) { const h = ic[k]; if (qq) { if (h === qq) qq = ''; continue } if (h === '"' || h === "'") qq = h; else if ('([{'.includes(h)) dd++; else if (')]}'.includes(h)) dd--; else if (!dd && (h === ':' || (h === '!' && ic[k + 1] !== '='))) { e = k; break } } let ex = ic.slice(0, e), rest = ic.slice(e), conv = '', spec: any[] | null = null; const cm = rest.match(/^!([rsa])/); if (cm) { conv = cm[1]; rest = rest.slice(2) } if (rest[0] === ':') spec = fstr(rest.slice(1), n); if (/[^=!<>]=\s*$/.test(ex)) { t += ex; ex = ex.replace(/=\s*$/, ''); if (!spec) conv ||= 'r' } if (!ex.trim()) fail('f-string içinde boş { } var.', n); if (t) { o.push(t); t = '' } o.push({ x: ifade(ex, n), conv, spec }); i = j; continue } if (c === '}') { i += s[i + 1] === '}' ? 2 : 1; t += '}'; continue } t += c; i++ }
  if (t) o.push(t); return o
}
const ifade = (s: string, n: number): N => { const tk = lex(s, n, true); const q = parse([...tk.slice(0, -1), { t: 'nl', v: '', n }, tk.at(-1)!]).prog[0]; if (q?.e !== 'ex') fail(`f-string ifadesi anlaşılamadı: {${s}}`, n); return q.x }

export function compilePython(src: string, bd: BoardInfo): Compiled {
  const diags: Diag[] = [], uses: PinUse[] = [], libs = new Set<string>(), add = (sev: Diag['sev'], kod: string, line: number, msg: string, coz?: string) => { if (!diags.some(d => d.line === line && d.msg === msg)) diags.push({ sev, kod, msg, coz, line, src: 'kod' }) }
  const bad = (): Compiled => ({ js: '', diags, uses, globals: [], ok: false, libs, py: true }); let prog: N[]
  try { prog = parse(lex(src)).prog } catch (e: any) { if (e instanceof CodeError) { add('hata', 'KOD', e.line, e.message, e.coz); return bad() } throw e }
  // --- kapsam: hangi adlar nerede tanımlı
  type Sc = { k: 'mod' | 'fn' | 'cls'; v: Set<string>; g: Set<string>; up: Sc | null }
  const G: Sc = { k: 'mod', v: new Set(), g: new Set(), up: null }, sabit = new Map<string, number | null>()
  const tnames = (t: N, o: Set<string>) => { if (t.e === 'id') o.add(t.v); else if (t.e === 'tup' || t.e === 'list') t.it.forEach((x: N) => tnames(x, o)); else if (t.e === 'star') tnames(t.x, o) }
  const wal = (x: any, o: Set<string>) => { if (!x || typeof x !== 'object') return; if (Array.isArray(x)) return x.forEach(y => wal(y, o)); if (x.e === 'wal') o.add(x.v); if (x.e === 'lam' || x.e === 'def' || x.e === 'class') return; for (const k in x) if (typeof x[k] === 'object') wal(x[k], o) }
  const collect = (b: N[], o: Set<string>, g: Set<string>, nl: Set<string>) => { for (const s of b ?? []) { switch (s.e) { case 'asg': s.t.forEach((t: N) => tnames(t, o)); break; case 'aug': tnames(s.t, o); break; case 'for': tnames(s.v, o); break; case 'def': case 'class': o.add(s.nm); break; case 'import': s.v.forEach((v: any) => o.add(v.as ?? v.m.split('.')[0])); break; case 'from': if (s.all) Object.keys(MODULLER[s.m] ?? {}).forEach(k => o.add(k)); else s.v.forEach((v: any) => o.add(v.as)); break; case 'with': s.it.forEach((i: any) => i.as && tnames(i.as, o)); break; case 'try': s.h.forEach((h: any) => { if (h.as) o.add(h.as); collect(h.b, o, g, nl) }); collect(s.f, o, g, nl); break; case 'global': s.v.forEach((v: string) => g.add(v)); break; case 'nonlocal': s.v.forEach((v: string) => nl.add(v)); break } if (!['def', 'class'].includes(s.e)) { for (const k of ['a', 'b', 'z']) if (Array.isArray(s[k])) collect(s[k], o, g, nl); for (const k of ['x', 'c', 'm']) wal(s[k], o) } } }
  collect(prog, G.v, G.v, new Set()); const deepG = (b: any) => { if (!b || typeof b !== 'object') return; if (Array.isArray(b)) return b.forEach(deepG); if (b.e === 'global') b.v.forEach((v: string) => { G.v.add(v); sabit.set(v, null) }); for (const k in b) if (typeof b[k] === 'object') deepG(b[k]) }; deepG(prog)
  for (const s of prog) if (s.e === 'asg' && s.t.length === 1 && s.t[0].e === 'id') { const k = s.t[0].v; sabit.set(k, !sabit.has(k) && s.x.e === 'num' && !s.x.f ? s.x.v : null) } else if (s.e === 'aug' && s.t.e === 'id') sabit.set(s.t.v, null)
  const board = /GPIO\.BOARD/.test(src), konst: string[] = []; let sc: Sc = G, tmp = 0, tmpMax = 0, kls = '', self = '', loop = 0, uid = 0, infn = false
  const S = (s: string) => JSON.stringify(s), Y = (s: string) => `(yield* ${s})`
  const ref = (v: string, n: number): string => { for (let s: Sc | null = sc; s; s = s.up) { if (s.g.has(v)) break; if (s.k === 'cls' && s === sc && s.v.has(v)) return `(C[${S(v)}]??P.cg(C,G,${S(v)}))`; if (s.k === 'fn' && s.v.has(v)) return `(l_${v}??P.nm(l_${v},${S(v)}))` } if (!G.v.has(v) && !Object.hasOwn(YERLESIK, v)) { const g = suggest(v, [...G.v, ...Object.keys(YERLESIK), ...(sc.k === 'fn' ? sc.v : [])]); add('hata', 'KOD', n, `"${v}" tanımlanmamış.`, modul(v) ?? (g ? `Bunu mu demek istedin: ${g}` : 'Kullanmadan önce bir değer ata.')) } return `(G[${S(v)}]??P.gl(G,${S(v)}))` }
  const modul = (v: string) => { const m = Object.keys(MODULLER).find(m => m === v || (Object.hasOwn(MODULLER[m], v) && /^[A-Z]/.test(v))); return m ? (m === v ? `En üste import ${m} yaz.` : `En üste from ${m} import ${v} yaz.`) : undefined }
  const setN = (v: string, x: string): string => { if (sc.g.has(v)) return `G[${S(v)}]=${x}`; for (let s: Sc | null = sc; s; s = s.up) { if (s.k === 'cls' && s === sc) return `C[${S(v)}]=${x}`; if (s.k === 'fn' && s.v.has(v)) return `l_${v}=${x}` } return `G[${S(v)}]=${x}` }
  const T_ = () => { const k = `$${tmp++}`; tmpMax = Math.max(tmpMax, tmp); return k }
  const args = (a: N[]) => `[${a.map(x => x.e === 'star' ? `...P.it(${ex(x.x)})` : ex(x)).join(',')}]`
  const kws = (k: any[]) => k.length ? `{${k.map(([n, x]) => n === null ? `...P.kw(${ex(x)})` : `${S(n)}:${ex(x)}`).join(',')}}` : ''
  const num = (x: N): number | null => x.e === 'num' && !x.f ? x.v : x.e === 'id' ? sabit.get(x.v) ?? null : null
  const PINF: Record<string, string> = { Pin: '', LED: 'w', PWMLED: 'w', Button: 'r', Buzzer: 'w', Servo: 'w', AngularServo: 'w', MotionSensor: 'r', PWM: 'w', ADC: 'r', OutputDevice: 'w', DigitalOutputDevice: 'w', DigitalInputDevice: 'r', DHT11: 'r', DHT22: 'r', TonalBuzzer: 'w' }
  function call(x: N): string {
    const f = x.f, nm = f.e === 'id' ? f.v : f.e === 'attr' ? f.k : ''
    if (x.a.length || x.kw.length) { const p0 = x.a[0] ?? x.kw.find((k: any) => k[0] === 'pin')?.[1], v = p0 ? num(p0) : null; if (v !== null && !board && (Object.hasOwn(PINF, nm) || (f.e === 'attr' && f.o.v === 'GPIO' && ['setup', 'output', 'input', 'add_event_detect'].includes(nm)))) uses.push({ fn: nm, pin: v, line: x.n }) }
    if (f.e === 'id' && f.v === 'super' && !x.a.length) { if (!kls) fail('super() yalnızca sınıf içinde kullanılır.', x.n); return `P.sup(${kls}.c,l_${self})` }
    const A = args(x.a), K = kws(x.kw); return f.e === 'attr' ? Y(`P.cm(${ex(f.o)},${S(f.k)},${A}${K ? ',' + K : ''})`) : Y(`P.call(${ex(f)},${A}${K ? ',' + K : ''})`)
  }
  const fpart = (P: any[]): string => P.map(q => typeof q === 'string' ? S(q) : `P.ff(${ex(q.x)},${S(q.conv)},${q.spec ? fpart(q.spec) || '""' : '""'})`).join('+')
  function ex(x: N): string {
    switch (x.e) {
      case 'num': if (!x.f) return x.v < 0 ? `(${x.v})` : String(x.v); konst.push(`new P.Fl(${x.v})`); return `K[${konst.length - 1}]`
      case 'str': return S(x.v); case 'bytes': return `P.by(${S(x.v)})`; case 'fstr': return `(""+${fpart(x.P)})`; case 'tf': return String(x.v); case 'none': return 'null'
      case 'id': return ref(x.v, x.n); case 'tup': return `P.tup(${args(x.it)})`; case 'list': return args(x.it); case 'set': return `new P.PySet(${args(x.it)})`
      case 'dict': return `P.dict([${x.it.map(([k, v]: any) => k === null ? `...P.di(${ex(v)})` : `[${ex(k)},${ex(v)}]`).join(',')}])`
      case 'attr': return `P.ga(${ex(x.o)},${S(x.k)})`; case 'idx': return `P.gi(${ex(x.o)},${ex(x.k)})`; case 'slice': return `new P.Sl(${x.a ? ex(x.a) : 'null'},${x.b ? ex(x.b) : 'null'},${x.c ? ex(x.c) : 'null'})`
      case 'call': return call(x); case 'bin': return `P.${x.op}(${ex(x.a)},${ex(x.b)})`; case 'un': return x.op === '+' ? ex(x.x) : `P.${x.op === '-' ? 'neg' : 'inv'}(${ex(x.x)})`; case 'not': return `(!${tr(x.x)})`
      case 'bool': { const t = T_(), a = ex(x.a), b = ex(x.b); return `(P.tr(${t}=${a})${x.op === 'and' ? `?${b}:${t}` : `?${t}:${b}`})` }
      case 'cmp': { if (x.r.length === 1) return cmp1(x.r[0][0], ex(x.a), ex(x.r[0][1])); let l = ex(x.a); return '(' + x.r.map(([op, b]: any, i: number) => { if (i === x.r.length - 1) return cmp1(op, l, ex(b)); const t = T_(), s = cmp1(op, l, `(${t}=${ex(b)})`); l = t; return s }).join('&&') + ')' }
      case 'tern': return `(${tr(x.c)}?${ex(x.a)}:${ex(x.b)})`; case 'wal': { const t = T_(); return `(${t}=${ex(x.x)},${setN(x.v, t)},${t})` }
      case 'lam': return func('<lambda>', x.ps, [{ e: 'return', n: x.n, x: x.x }], x.n)
      case 'comp': { const o: Sc = { k: 'fn', v: new Set(), g: new Set(), up: sc }; const first = ex(x.g[0].it), ps = sc, pt = tmp, pm = tmpMax; x.g.forEach((g: any) => tnames(g.t, o.v)); sc = o; tmp = 0; tmpMax = 0; let b = x.k === 'dict' ? `o.push([${ex(x.x)},${ex(x.v)}]);` : `o.push(${ex(x.x)});`; for (let i = x.g.length - 1; i >= 0; i--) { const g = x.g[i], c = g.c.map((q: N) => tr(q)).join('&&'); b = `for(const $v of P.it(${i ? ex(g.it) : 'a0'})){${asg(g.t, '$v')};R.t+=2;if(R.t>=R.lim)yield* R.brk();${c ? `if(${c}){${b}}` : b}}` } const dec = decl(o.v); sc = ps; const js = `(function*(a0){${dec}const o=[];${b}return o})(${first})`; tmp = pt; tmpMax = pm; return x.k === 'dict' ? `P.dict(${Y(js)})` : x.k === 'set' ? `new P.PySet(${Y(js)})` : Y(js) }
      case 'star': return fail('* burada kullanılamaz.', x.n)
    } return fail('Desteklenmeyen ifade.', x.n)
  }
  const cmp1 = (op: string, a: string, b: string) => op === '==' ? `P.eq(${a},${b})` : op === '!=' ? `(!P.eq(${a},${b}))` : op === 'in' ? `P.has(${b},${a})` : op === 'not in' ? `(!P.has(${b},${a}))` : op === 'is' ? `P.is(${a},${b})` : op === 'is not' ? `(!P.is(${a},${b}))` : `P.lt(${a},${b},${S(op)})`
  const tr = (x: N): string => ['cmp', 'not', 'tf'].includes(x.e) ? ex(x) : `P.tr(${ex(x)})`
  const decl = (v: Set<string>, skip: string[] = []) => { const L = [...[...v].filter(x => !skip.includes(x)).map(x => 'l_' + x), ...Array.from({ length: tmpMax }, (_, i) => '$' + i)]; return L.length ? `let ${L.join(',')};` : '' }
  const asg = (t: N, v: string): string => { switch (t.e) { case 'id': return setN(t.v, v); case 'attr': return `P.sa(${ex(t.o)},${S(t.k)},${v})`; case 'idx': return `P.si(${ex(t.o)},${ex(t.k)},${v})`; case 'tup': case 'list': { const u = `u${uid++}`, si = t.it.findIndex((q: N) => q.e === 'star'); return `const ${u}=P.up(${v},${t.it.length},${si});` + t.it.map((q: N, i: number) => asg(q.e === 'star' ? q.x : q, `${u}[${i}]`)).join(';') } } return fail('Bu ifadeye değer atanamaz.', t.n) }
  function func(nm: string, ps: any[], b: N[], n: number): string {
    const defs = `[${ps.map(q => `{n:${S(q.n)},k:${S(q.k)}${q.d ? `,d:${ex(q.d)}` : ''}}`).join(',')}]`, o: Sc = { k: 'fn', v: new Set(ps.map(q => q.n)), g: new Set(), up: sc.k === 'cls' ? sc.up : sc }, nl = new Set<string>(); collect(b, o.v, o.g, nl); for (const v of [...o.g, ...nl]) o.v.delete(v)
    const ps0 = sc, pt = tmp, pm = tmpMax, pself = self, pl = loop, pi = infn, pk = kls; if (ps0.k === 'cls') self = ps[0]?.n ?? ''; else if (!self) kls = ''; sc = o; tmp = tmpMax = 0; loop = 0; infn = true; const js = body(b), d = decl(o.v, ps.map(q => q.n)); sc = ps0; tmp = pt; tmpMax = pm; self = pself; loop = pl; infn = pi; kls = pk
    void n; return `P.fn(${S(nm)},${defs},function*(${ps.map(q => 'l_' + q.n).join(',')}){${d}${js}return null})`
  }
  const tick = (n: number) => `R.t+=${bd.fam === 'rpi' ? 3 : 6};R.line=${n};if(R.t>=R.lim)yield* R.brk();`
  const body = (b: N[]): string => b.map(st).join('\n')
  function st(s: N): string { const t0 = tmp; try { return st0(s) } catch (e: any) { if (e instanceof CodeError) { add('hata', 'KOD', e.line, e.message, e.coz); return '' } throw e } finally { tmp = t0 } }
  function st0(s: N): string {
    const n = s.n; switch (s.e) {
      case 'pass': return tick(n); case 'break': case 'continue': if (!loop) fail(`${s.e} yalnızca döngü içinde kullanılır.`, n); return s.e + ';'
      case 'ex': if (s.x.e === 'cmp' && s.x.r[0][0] === '==') add('uyari', 'ETKISIZ', n, 'Bu satır karşılaştırma yapıyor ama sonucu kullanmıyor.', 'Atama için tek = kullan.'); else if ((s.x.e === 'attr' && /^(on|off|toggle|show|clear|sleep|start|stop|close)$/.test(s.x.k)) || (s.x.e === 'id' && prog.some(q => q.e === 'def' && q.nm === s.x.v))) add('uyari', 'ETKISIZ', n, 'İşlev çağrılmıyor, parantez eksik.', 'Sonuna () ekle.'); return s.x.e === 'str' ? '' : tick(n) + ex(s.x) + ';'
      case 'asg': { const v = ex(s.x); return tick(n) + (s.t.length === 1 && s.t[0].e === 'id' ? asg(s.t[0], v) + ';' : `{const v=${v};${s.t.map((t: N) => `{${asg(t, 'v')}}`).join('')}}`) }
      case 'aug': { const op = BIN[s.op]?.[1] ?? 'pow', x = ex(s.x); if (s.t.e === 'id') return tick(n) + asg(s.t, `P.iop(${S(op)},${ref(s.t.v, n)},${x})`) + ';'; if (s.t.e === 'attr') return `${tick(n)}{const o=${ex(s.t.o)};P.sa(o,${S(s.t.k)},P.iop(${S(op)},P.ga(o,${S(s.t.k)}),${x}))}`; return `${tick(n)}{const o=${ex(s.t.o)},k=${ex(s.t.k)};P.si(o,k,P.iop(${S(op)},P.gi(o,k),${x}))}` }
      case 'if': return `${tick(n)}if(${tr(s.c)}){${body(s.a)}}${s.b ? `else{${body(s.b)}}` : ''}`
      case 'while': { const z = s.z ? `z${uid++}` : ''; loop++; const b = body(s.b); loop--; return `${z ? `let ${z}=true;` : ''}while(true){${tick(n)}if(!${tr(s.c)})break;${z ? `${z}=false;` : ''}${b}${z ? `${z}=true;` : ''}}${z ? `if(${z}){${body(s.z)}}` : ''}` }
      case 'for': { const z = s.z ? `z${uid++}` : '', it = ex(s.x); loop++; const b = body(s.b); loop--; const v = `v${uid++}`; return `${tick(n)}${z ? `let ${z}=true;` : ''}for(const ${v} of P.it(${it})){${z ? `${z}=false;` : ''}{${asg(s.v, v)}}${tick(n)}${b}${z ? `${z}=true;` : ''}}${z ? `if(${z}){${body(s.z)}}` : ''}` }
      case 'def': { let f = func(s.nm, s.ps, s.b, n); for (const d of [...(s.deco ?? [])].reverse()) f = d.e === 'attr' && d.k === 'setter' ? `P.setter(${ex(d.o)},${f})` : Y(`P.call(${ex(d)},[${f}])`); return tick(n) + setN(s.nm, f) + ';' }
      case 'class': { const k = `k${uid++}`, ps = sc, pk = kls, pself = self, o: Sc = { k: 'cls', v: new Set(), g: new Set(), up: sc }; const bs = `[${s.bs.map(ex).join(',')}]`; collect(s.b, o.v, o.g, new Set()); sc = o; kls = k; const pt = tmp, pm = tmpMax; tmp = tmpMax = 0; const b = body(s.b), d = tmpMax ? decl(new Set()) : ''; tmp = pt; tmpMax = pm; sc = ps; kls = pk; self = pself; let c = Y(`(function*(){const ${k}={c:null},C=Object.create(null);${d}${b};return ${k}.c=P.cls(${S(s.nm)},${bs},C)})()`); for (const q of [...(s.deco ?? [])].reverse()) c = Y(`P.call(${ex(q)},[${c}])`); return tick(n) + setN(s.nm, c) + ';' }
      case 'return': if (!infn) fail('return yalnızca işlev içinde kullanılır.', n); return `${tick(n)}return ${s.x ? ex(s.x) : 'null'};`
      case 'global': case 'nonlocal': return ''
      case 'del': return tick(n) + s.v.map((v: N) => v.e === 'id' ? setN(v.v, 'undefined') : v.e === 'idx' ? `P.dl(${ex(v.o)},${ex(v.k)})` : fail('Bu ifade silinemez.', n)).join(';') + ';'
      case 'assert': return `${tick(n)}if(!${tr(s.c)})P.err("AssertionError",${s.m ? `P.str(${ex(s.m)})` : '""'});`
      case 'raise': return `${tick(n)}${s.x ? `throw ${Y(`P.ra(${ex(s.x)})`)}` : 'P.rr()'};`
      case 'import': return tick(n) + s.v.map((v: any) => { chkM(v.m, n); return setN(v.as ?? v.m.split('.')[0], `P.mod(${S(v.as ? v.m : v.m.split('.')[0])})`) }).join(';') + ';'
      case 'from': { chkM(s.m, n); const M = MODULLER[s.m]; if (s.all) return `${tick(n)}P.star(G,${S(s.m)});`; return tick(n) + s.v.map((v: any) => { if (M && !Object.hasOwn(M, v.k)) { const g = suggest(v.k, Object.keys(M)); fail(`${s.m} modülünde "${v.k}" yok.`, n, g ? `Bunu mu demek istedin: ${g}` : 'Desteklenenler: ' + Object.keys(M).join(', ')) } return setN(v.as, `P.ga(P.mod(${S(s.m)}),${S(v.k)})`) }).join(';') + ';' }
      case 'with': { let b = body(s.b); for (const i of [...s.it].reverse()) { const w = `w${uid++}`; b = `{const ${w}=${ex(i.x)},${w}e=${Y(`P.ent(${w})`)};${i.as ? `{${asg(i.as, w + 'e')}}` : ''}try{${b}}finally{yield* P.exi(${w})}}` } return tick(n) + b }
      case 'try': { const x = `e${uid++}`, z = s.z ? `z${uid++}` : ''; let h = ''; if (s.h.length) { h = `catch(${x}_){const ${x}=P.ex(${x}_);` + s.h.map((q: any, i: number) => `${i ? 'else ' : ''}if(${q.x ? `P.em(${x},${ex(q.x)})` : 'true'}){${q.as ? `${setN(q.as, x)};` : ''}P.cur=${x};${body(q.b)}}`).join('') + (s.h.some((q: any) => !q.x) ? '' : `else throw ${x}_;`) + '}' } return `${tick(n)}${z ? `let ${z}=false;` : ''}try{${body(s.b)}${z ? `${z}=true;` : ''}}${h}${s.f ? `finally{${z ? `if(${z}){${body(s.z)}}` : ''}${body(s.f)}}` : z ? `if(${z}){${body(s.z)}}` : ''}` }
    } return fail('Desteklenmeyen satır.', n)
  }
  const chkM = (m: string, n: number) => { if (!Object.hasOwn(MODULLER, m)) { const g = suggest(m, Object.keys(MODULLER)); fail(`"${m}" modülü simülasyonda yok.`, n, (g ? `Bunu mu demek istedin: ${g}. ` : '') + 'Desteklenenler: ' + Object.keys(MODULLER).join(', ')) } libs.add(m); if (['machine', 'neopixel', 'network', 'urequests', 'ssd1306'].includes(m) && bd.fam === 'rpi') fail(`${m} bir MicroPython modülüdür, Raspberry Pi'de yoktur.`, n, m === 'machine' ? 'from gpiozero import LED kullan.' : m === 'urequests' ? 'import requests kullan.' : undefined); if (['RPi.GPIO', 'gpiozero', 'smbus2', 'smbus', 'RPLCD.i2c', 'signal', 'serial'].includes(m) && bd.fam !== 'rpi') fail(`${m} yalnızca Raspberry Pi üzerinde çalışır.`, n, 'Bu kartta from machine import Pin kullan.'); if (['network', 'urequests'].includes(m) && !bd.kablosuz) fail('Bu kartta Wi-Fi yok.', n, 'Pico W ya da ESP32 kullan.') }
  const js0 = body(prog), d0 = decl(new Set()), fin = 'yield* P.son();', gl = [...G.v].filter(v => !prog.some(s => (s.e === 'def' || s.e === 'class') && s.nm === v || s.e === 'import' && s.v.some((q: any) => (q.as ?? q.m.split('.')[0]) === v) || s.e === 'from' && (s.all ? Object.hasOwn(MODULLER[s.m] ?? {}, v) : s.v.some((q: any) => q.as === v))))
  const ok = !diags.some(d => d.sev === 'hata')
  return { js: `"use strict";const G=Object.create(null),K=[${konst.join(',')}],W_={};G.__name__="__main__";for(const k of ${S(gl.join(','))}.split(","))if(k)W_[k]=()=>P.wv(G[k]);\nreturn {watch:W_,init:function*(){},setup:function*(){${d0}try{${js0}}finally{${fin}}},loop:function*(){yield* R.pass(1000000)}}`, diags, uses, globals: gl.map(name => ({ name, t: '' })), ok, libs, py: true }
}
