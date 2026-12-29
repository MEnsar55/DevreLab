import { CodeError, pre, type Tok } from './lexer'
export type T =
  | { k: 'int'; b: 8 | 16 | 32 | 64; s: boolean; ch?: boolean } | { k: 'flt' } | { k: 'dbl' } | { k: 'bool' } | { k: 'void' } | { k: 'str' }
  | { k: 'ptr'; to: T } | { k: 'arr'; of: T; n: Ex | null; len?: number } | { k: 'obj'; name: string } | { k: 'lib'; name: string } | { k: 'fn'; ret: T; ps: T[] } | { k: 'auto' }
export type Ex = { e: string; n: number; [k: string]: any }
export type St = { s: string; n: number; [k: string]: any }
export interface Param { name: string; t: T; ref: boolean; def?: Ex }
export interface Func { name: string; ret: T; ps: Param[]; body: St | null; n: number; cls?: string; inits?: { name: string; args: Ex[] }[]; retRef?: boolean }
export interface Var { name: string; t: T; init?: Ex; args?: Ex[]; n: number; isStatic?: boolean; isConst?: boolean; ref?: boolean }
export interface Cls { name: string; fields: Var[]; methods: Func[]; base?: string; n: number }
export interface Prog { vars: Var[]; funcs: Func[]; classes: Map<string, Cls>; enums: Map<string, number>; order: ({ v: Var } | { c: string })[]; includes: { name: string; line: number }[] }
export const I = (b: 8 | 16 | 32 | 64, s = true): T => ({ k: 'int', b, s })
const ALIAS: Record<string, T> = { int8_t: I(8), uint8_t: I(8, false), byte: I(8, false), int16_t: I(16), uint16_t: I(16, false), word: I(16, false), int32_t: I(32), uint32_t: I(32, false), int64_t: I(64), uint64_t: I(64, false), boolean: { k: 'bool' }, String: { k: 'str' }, __FlashStringHelper: I(8), gpio_num_t: I(32), TickType_t: I(32, false), BaseType_t: I(32), time_t: I(32) }
const PREC: Record<string, number> = { '||': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6, '<': 7, '>': 7, '<=': 7, '>=': 7, '<<': 8, '>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10 }
const ASG = new Set(['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>='])
const BASE = new Set(['int', 'char', 'float', 'double', 'bool', 'void', 'long', 'short', 'unsigned', 'signed', 'auto'])
const QUAL = new Set(['const', 'volatile', 'static', 'constexpr', 'inline', 'register', 'extern', 'PROGMEM', 'IRAM_ATTR', 'ICACHE_RAM_ATTR', 'virtual', 'explicit', 'mutable', 'struct', 'enum', 'class', 'override', 'typename'])
export function parseProgram(src: string, libs: Set<string>, intBits: 16 | 32, defs: Record<string, string>): Prog {
  const { toks, includes } = pre(src, defs); let p = 0
  const INT = I(intBits), types = new Map<string, T>(Object.entries(ALIAS)); types.set('size_t', I(intBits, false)); types.set('uint', I(32, false))
  for (const l of libs) types.set(l, { k: 'lib', name: l })
  const pr: Prog = { vars: [], funcs: [], classes: new Map(), enums: new Map(), order: [], includes }
  const cur = () => toks[p], at = (v: string, k = 0) => toks[p + k]?.v === v && toks[p + k].t !== 'str' && toks[p + k].t !== 'chr'
  const desc = (t: Tok) => t.t === 'eof' ? 'dosyanın sonu' : `"${t.v}"`
  const fail = (m: string, c?: string, n = cur().n): never => { throw new CodeError(m, n, c) }
  const eat = (v: string) => at(v) ? (p++, true) : false
  const need = (v: string, ctx = '') => {
    if (at(v)) return toks[p++]; const pv = toks[p - 1] ?? cur()
    if (v === ';') fail('Noktalı virgül (;) eksik.', `${pv.n}. satırın sonuna ; ekle.`, pv.n)
    if (cur().t === 'eof' && v === '}') fail('Kapanmamış { bloğu var, } eksik.', 'Açtığın her { için bir } olmalı.')
    return fail(`"${v}" bekleniyordu, ${desc(cur())} bulundu${ctx ? ' (' + ctx + ')' : ''}.`)
  }
  const ident = (w = 'ad') => { const t = cur(); if (t.t !== 'id') fail(`Burada bir ${w} bekleniyordu, ${desc(t)} bulundu.`); p++; return t.v }
  /** Sınıf::Tür biçimindeki iç tür adı mı? */
  const ic = (q: number) => pr.classes.has(toks[p + q]?.v) && toks[p + q + 1]?.v === '::' && types.has(toks[p + q + 2]?.v) && toks[p + q + 3]?.v !== '('
  const isType = (k = 0): boolean => { let q = k; while (toks[p + q]?.t === 'id' && QUAL.has(toks[p + q].v)) q++; const t = toks[p + q]; if (!t || t.t !== 'id') return false; if (BASE.has(t.v)) return true; if (t.v === 'std') return true; if (ic(q)) return true; return types.has(t.v) && toks[p + q + 1]?.v !== '(' && toks[p + q + 1]?.v !== '.' && toks[p + q + 1]?.v !== '::' }
  let fStatic = false, fConst = false
  function baseType(): T {
    let sg: boolean | null = null, lg = 0, sh = false, b: string | null = null, r: T | null = null; fStatic = false; fConst = false
    for (;;) {
      const t = cur(); if (t.t !== 'id') break
      if (QUAL.has(t.v)) { if (t.v === 'static') fStatic = true; if (t.v === 'const' || t.v === 'constexpr' || t.v === 'PROGMEM') fConst = true; p++; continue }
      if (t.v === 'std' && at('::', 1)) { p += 2; continue }
      if (r) break
      if (ic(0) && b === null) { p += 2; continue }
      if (t.v === 'unsigned') { sg = false; p++; continue } if (t.v === 'signed') { sg = true; p++; continue }
      if (t.v === 'long') { lg++; p++; continue } if (t.v === 'short') { sh = true; p++; continue }
      if (b === null && sg === null && !lg && !sh && types.has(t.v)) { r = types.get(t.v)!; p++; if (/JsonDocument$/.test(t.v) && at('<')) { while (!eat('>')) p++ } continue }
      if (b === null && BASE.has(t.v)) { b = t.v; p++; continue }
      break
    }
    if (r) return r
    if (b === 'float') return { k: 'flt' }; if (b === 'double') return intBits === 16 ? { k: 'flt' } : { k: 'dbl' }
    if (b === 'bool') return { k: 'bool' }; if (b === 'void') return { k: 'void' }; if (b === 'auto') return { k: 'auto' }
    if (b === 'char') return { k: 'int', b: 8, s: sg !== false, ch: sg === null }
    if (lg >= 2) return I(64, sg !== false); if (lg) return I(32, sg !== false); if (sh) return I(16, sg !== false)
    if (b === 'int' || sg !== null) return I(intBits, sg !== false)
    return fail(`Tür bekleniyordu, ${desc(cur())} bulundu.`)
  }
  const ptrs = (t: T): T => { while (at('*') || at('const') && at('*', 1)) { p++; t = { k: 'ptr', to: t } } while (eat('const')); return t }
  const dims = (t: T): T => { if (!eat('[')) return t; const n = at(']') ? null : expr(); need(']'); return { k: 'arr', of: dims(t), n } }
  function params(): Param[] {
    need('('); const o: Param[] = []; if (eat(')')) return o; if (at('void') && at(')', 1)) { p += 2; return o }
    do {
      if (!isType()) fail(`Parametre türü bekleniyordu, ${desc(cur())} bulundu.`, 'Her parametrenin türünü yaz: void f(int x)')
      let t = ptrs(baseType()); if (at('(') && at('*', 1)) { p += 2; const nm = ident(); need(')'); const ps = params().map(x => x.t); o.push({ name: nm, t: { k: 'fn', ret: t, ps }, ref: false }); continue }
      const ref = eat('&'); const nm = cur().t === 'id' ? ident() : '_' + p; t = dims(t); if (t.k === 'arr') t = { k: 'ptr', to: t.of }
      o.push({ name: nm, t, ref, def: eat('=') ? assign() : undefined })
    } while (eat(',')); need(')'); return o
  }
  const initVal = (): Ex => { if (at('{')) { const n = cur().n; p++; const it: Ex[] = []; while (!at('}')) { if (at('.')) { p++; ident(); need('=') } it.push(initVal()); if (!eat(',')) break } need('}'); return { e: 'list', n, it } } return assign() }
  function declr(t0: T, st: boolean, ct: boolean): Var {
    const n = cur().n; let t = ptrs(t0); const ref = eat('&')
    if (at('(') && at('*', 1)) { p += 2; const nm = ident(); need(')'); const ps = params().map(x => x.t); const v: Var = { name: nm, t: { k: 'fn', ret: t, ps }, n }; if (eat('=')) v.init = assign(); return v }
    const name = ident('değişken adı'); t = dims(t); const v: Var = { name, t, n, isStatic: st, isConst: ct, ref }
    while (eat('PROGMEM'));
    if (eat('=')) v.init = initVal(); else if (at('{')) v.init = initVal(); else if (at('(')) { p++; v.args = args() }
    return v
  }
  const args = (): Ex[] => { const o: Ex[] = []; if (eat(')')) return o; do o.push(at('{') ? initVal() : assign()); while (eat(',')); need(')', 'işlev parametreleri'); return o }
  // ---- İfadeler
  function expr(): Ex { let l = assign(); while (at(',')) { const n = cur().n; p++; l = { e: 'comma', n, a: l, b: assign() } } return l }
  function assign(): Ex { const l = tern(), t = cur(); if (t.t === 'op' && ASG.has(t.v)) { p++; return { e: 'asg', n: t.n, op: t.v, l, r: at('{') ? initVal() : assign() } } return l }
  function tern(): Ex { const c = bin(0), n = cur().n; if (eat('?')) { const a = assign(); need(':'); return { e: 'tern', n, c, a, b: assign() } } return c }
  function bin(m: number): Ex { let l = unary(); for (;;) { const t = cur(); if (t.t !== 'op' || !(PREC[t.v] > m)) return l; p++; l = { e: 'bin', n: t.n, op: t.v, l, r: bin(PREC[t.v]) } } }
  function unary(): Ex {
    const t = cur()
    if (t.t === 'op') {
      if (t.v === '++' || t.v === '--') { p++; return { e: 'pre', n: t.n, op: t.v, x: unary() } }
      if ('-+!~*&'.includes(t.v) && t.v.length === 1) { p++; return { e: 'un', n: t.n, op: t.v, x: unary() } }
      if (t.v === '(' && isType(1)) { const q = p; p++; const ty = ptrs(baseType()); eat('&'); if (eat(')')) return { e: 'cast', n: t.n, t: ty, x: unary() }; p = q }
      if (t.v === '&&') fail('Burada && beklenmiyordu.')
    }
    if (at('sizeof')) { p++; const par = eat('('); if (par && isType()) { const ty = dims(ptrs(baseType())); need(')'); return { e: 'sizeT', n: t.n, t: ty } } const x = par ? expr() : unary(); if (par) need(')'); return { e: 'sizeE', n: t.n, x } }
    if (at('new')) { p++; const ty = baseType(); if (eat('[')) { const n = expr(); need(']'); return { e: 'newA', n: t.n, t: ty, len: n } } return { e: 'new', n: t.n, t: ty, args: eat('(') ? args() : [] } }
    if (at('delete')) { p++; if (eat('[')) need(']'); unary(); return { e: 'num', n: t.n, v: 0, t: INT } }
    return post(prim())
  }
  function post(x: Ex): Ex {
    for (;;) { const t = cur(); if (t.t !== 'op') return x
      if (t.v === '(') { p++; x = { e: 'call', n: t.n, f: x, args: args() } }
      else if (t.v === '[') { p++; const i = expr(); need(']'); x = { e: 'idx', n: t.n, a: x, i } }
      else if (t.v === '.' || t.v === '->') { p++; x = { e: 'mem', n: t.n, o: x, m: ident('üye adı'), arrow: t.v === '->' }; if ((x.m === 'as' || x.m === 'is' || x.m === 'to') && at('<')) { p++; const ty = ptrs(baseType()); need('>'); need('('); need(')'); x = { e: 'jas', n: t.n, o: x.o, m: x.m, t: ty } } }
      else if (t.v === '++' || t.v === '--') { p++; x = { e: 'post', n: t.n, op: t.v, x } }
      else return x }
  }
  function prim(): Ex {
    const t = cur(), n = t.n
    if (t.t === 'num') { p++; const m = t.v.match(/^(.*?)([uUlLfF]*)$/)!; let [, a, suf] = m; if (/^0x/i.test(t.v)) { a = t.v.replace(/[uUlL]+$/, ''); suf = t.v.slice(a.length) } const fl = !/^0[xb]/i.test(a) && /[.eE]/.test(a) || /f/i.test(suf) && !/^0x/i.test(a); if (fl) return { e: 'num', n, v: Number(a), t: /f/i.test(suf) || intBits === 16 ? { k: 'flt' } : { k: 'dbl' } }
      const v = /^0b/i.test(a) ? parseInt(a.slice(2), 2) : /^0x/i.test(a) ? parseInt(a, 16) : /^0\d/.test(a) ? parseInt(a, 8) : Number(a); const u = /u/i.test(suf), l = /l/i.test(suf), hex = /^0/.test(a) && a.length > 1
      const b = l || v > (intBits === 16 ? (hex || u ? 65535 : 32767) : 4294967295) ? (v > 4294967295 ? 64 : 32) : intBits; return { e: 'num', n, v, t: I(b, !(u || (hex && b === 16 && v > 32767) || (b === 32 && v > 2147483647))) } }
    if (t.t === 'str') { let v = ''; while (cur().t === 'str') v += toks[p++].v; return { e: 'str', n, v } }
    if (t.t === 'chr') { p++; return { e: 'num', n, v: (t.v.charCodeAt(0) << 24) >> 24, t: { k: 'int', b: 8, s: true, ch: true } } }
    if (t.t === 'id') {
      if (['static_cast', 'reinterpret_cast', 'const_cast', 'dynamic_cast'].includes(t.v)) { p++; need('<'); const ty = ptrs(baseType()); need('>'); need('('); const x = expr(); need(')'); return { e: 'cast', n, t: ty, x } }
      if (BASE.has(t.v) || (types.has(t.v) && (at('(', 1) || at('{', 1)))) { const ty = baseType(); if (at('{')) return { e: 'ctor', n, t: ty, args: initVal().it }; need('('); return { e: 'ctor', n, t: ty, args: args() } }
      p++; if (at('::')) { p++; const m = ident(); return { e: 'id', n, v: m, scope: t.v } }
      if (t.v === 'true' || t.v === 'false') return { e: 'bool', n, v: t.v === 'true' }
      if (t.v === 'NULL' || t.v === 'nullptr') return { e: 'null', n }
      if (t.v === 'this') return { e: 'this', n }
      return { e: 'id', n, v: t.v }
    }
    if (eat('(')) { const x = expr(); need(')'); return { e: 'par', n, x } }
    if (at('[')) { p++; if (!eat(']')) fail('Lambda yakalama listesi desteklenmiyor.', '[] ile boş liste kullan ya da ayrı bir işlev yaz.'); const ps = at('(') ? params() : []; if (eat('->')) baseType(); return { e: 'lam', n, ps, body: block() } }
    if (t.v === '}') fail('Beklenmeyen } — ifade yarım kalmış.')
    return fail(`İfade bekleniyordu, ${desc(t)} bulundu.`)
  }
  // ---- Deyimler
  function block(): St { const n = need('{').n, b: St[] = []; while (!at('}')) { if (cur().t === 'eof') need('}'); b.push(stmt()) } p++; return { s: 'block', n, b } }
  function varDecl(): St { const n = cur().n, t = baseType(), st = fStatic, ct = fConst, vs: Var[] = []; do vs.push(declr(t, st, ct)); while (eat(',')); need(';'); return { s: 'var', n, vs } }
  function stmt(): St {
    const t = cur(), n = t.n
    if (at('{')) return block(); if (eat(';')) return { s: 'empty', n }
    if (t.t === 'id') switch (t.v) {
      case 'if': { p++; eat('constexpr'); need('('); const c = cond(); need(')'); const a = stmt(); return { s: 'if', n, c, a, b: eat('else') ? stmt() : null } }
      case 'while': { p++; need('('); const c = cond(); need(')'); return { s: 'while', n, c, b: stmt() } }
      case 'do': { p++; const b = stmt(); if (!eat('while')) fail('do bloğundan sonra while bekleniyordu.'); need('('); const c = expr(); need(')'); need(';'); return { s: 'do', n, c, b } }
      case 'for': {
        p++; need('('); if (isType()) { const q = p, ty = ptrs(baseType()), ref = eat('&'); if (cur().t === 'id' && at(':', 1)) { const nm = ident(); p++; const x = expr(); need(')'); return { s: 'each', n, t: ty, ref, name: nm, x, b: stmt() } } p = q }
        const i = eat(';') ? null : isType() ? varDecl() : (() => { const e = expr(); need(';', 'for döngüsü'); return { s: 'ex', n, x: e } as St })()
        const c = at(';') ? null : expr(); need(';', 'for döngüsü'); const u = at(')') ? null : expr(); need(')'); return { s: 'for', n, i, c, u, b: stmt() }
      }
      case 'switch': { p++; need('('); const x = expr(); need(')'); need('{'); const cs: any[] = []; while (!eat('}')) { const ln = cur().n; if (eat('case')) { const v = tern(); need(':', 'case'); cs.push({ v, n: ln, b: [] }) } else if (eat('default')) { need(':', 'default'); cs.push({ v: null, n: ln, b: [] }) } else { if (!cs.length) fail('switch içinde önce case yazılmalı.'); cs.at(-1).b.push(stmt()) } } return { s: 'switch', n, x, cs } }
      case 'break': p++; need(';'); return { s: 'break', n }
      case 'continue': p++; need(';'); return { s: 'continue', n }
      case 'return': { p++; const x = at(';') ? null : at('{') ? initVal() : expr(); need(';'); return { s: 'return', n, x } }
      case 'goto': fail('goto desteklenmiyor.')
      case 'else': fail('else için eşleşen if yok.', 'Önceki if satırından sonra fazladan ; ya da } olabilir.')
    }
    if (isType()) { if (cur().v === 'enum' || (cur().v === 'struct' && at('{', 2))) { top(); return { s: 'empty', n } } return varDecl() }
    if (t.t === 'id' && toks[p + 1]?.t === 'id' && !QUAL.has(t.v)) fail(`"${t.v}" adında bir tür yok.`, libHint(t.v))
    const x = expr(); need(';'); return { s: 'ex', n, x }
  }
  const cond = (): Ex => { if (isType()) { const t = baseType(), v = declr(t, false, false); return { e: 'decl', n: v.n, v } } return expr() }
  const libHint = (v: string) => libs.has(v) ? undefined : 'Yazımı kontrol et ya da kütüphanenin desteklenenler listesinde olduğuna bak.'
  // ---- Üst düzey
  function enumDecl() { const nm = cur().t === 'id' ? ident() : ''; if (nm) types.set(nm, INT); if (eat(':')) baseType(); if (!at('{')) return false; p++; let v = 0; while (!eat('}')) { const k = ident(); if (eat('=')) v = constEval(tern()); pr.enums.set(k, v++); if (!eat(',')) { need('}'); break } } return true }
  const constEval = (x: Ex): number => { if (x.e === 'num') return x.v; if (x.e === 'par') return constEval(x.x); if (x.e === 'un') { const v = constEval(x.x); return x.op === '-' ? -v : x.op === '~' ? ~v : v } if (x.e === 'id' && pr.enums.has(x.v)) return pr.enums.get(x.v)!; if (x.e === 'bin') { const a = constEval(x.l), b = constEval(x.r); return x.op === '+' ? a + b : x.op === '-' ? a - b : x.op === '*' ? a * b : x.op === '<<' ? a << b : x.op === '|' ? a | b : 0 } return fail('Sabit değer bekleniyordu.', undefined, x.n) }
  function structDecl(): string {
    const n = cur().n, nm = cur().t === 'id' ? ident() : '_anon' + p; const c: Cls = { name: nm, fields: [], methods: [], n }; types.set(nm, { k: 'obj', name: nm }); pr.classes.set(nm, c); pr.order.push({ c: nm })
    if (eat(':')) { eat('public'); eat('private'); c.base = ident() } need('{')
    while (!eat('}')) {
      if ((at('public') || at('private') || at('protected')) && at(':', 1)) { p += 2; continue }
      if (eat(';')) continue
      if (at('~')) { p++; ident(); params(); at('{') ? block() : need(';'); continue }
      while (at('explicit') || at('virtual')) p++
      if (at('friend')) { while (!at(';')) p++; continue }
      if (at('typedef')) { top(); continue }
      if (at('struct') && at('{', 2)) { p++; const t: T = { k: 'obj', name: structDecl() }; if (!at(';')) do c.fields.push(declr(t, false, false)); while (eat(',')); need(';'); continue }
      if (at('enum')) { p++; if (at('class') || at('struct')) p++; if (enumDecl()) { if (!at(';')) do c.fields.push(declr(INT, false, false)); while (eat(',')); need(';') } continue }
      if (at(nm) && at('(', 1)) { const ln = cur().n; p++; const ps = params(), f: Func = { name: '', ret: { k: 'void' }, ps, body: null, n: ln, cls: nm }; ctorRest(f); c.methods.push(f); continue }
      if (!isType()) fail(`Sınıf içinde tür bekleniyordu, ${desc(cur())} bulundu.`)
      const t = baseType(); let first = true
      do { const q = p, t2 = ptrs(t); eat('&'); if (first && cur().t === 'id' && at('(', 1) && (toks[p + 2].v === ')' || isType(2))) { const ln = cur().n, m = ident(), ps = params(); while (eat('const') || eat('override')); const f: Func = { name: m, ret: t2, ps, body: null, n: ln, cls: nm }; if (at('{')) f.body = block(); else { if (eat('=')) p++; need(';') } c.methods.push(f); first = false; break } p = q; c.fields.push(declr(t, fStatic, fConst)); first = false; if (!at(',')) { need(';'); break } } while (eat(','))
    }
    return nm
  }
  const ctorRest = (f: Func) => { if (eat(':')) { f.inits = []; do { const nm = ident(); const b = eat('{') ? '}' : (need('('), ')'); const a: Ex[] = []; if (!eat(b)) { do a.push(assign()); while (eat(',')); need(b) } f.inits.push({ name: nm, args: a }) } while (eat(',')) } if (at('{')) f.body = block(); else need(';') }
  function top() {
    if (eat(';')) return
    if (at('using')) { while (!eat(';')) p++; return }
    if (at('typedef')) { p++; if (at('struct') || at('enum')) { const st = cur().v; p++; let t: T; if (st === 'struct') { if (at('{') || at('{', 1)) t = { k: 'obj', name: structDecl() }; else t = baseType() } else { enumDecl(); t = INT } const nm = ident(); types.set(nm, t); need(';'); return } const t = ptrs(baseType()); if (at('(')) { p += 2; const nm = ident(); need(')'); types.set(nm, { k: 'fn', ret: t, ps: params().map(x => x.t) }); need(';'); return } const nm = ident(); types.set(nm, dims(t)); need(';'); return }
    if (at('enum')) { const q = p; p++; if (at('class') || at('struct')) p++; if (enumDecl()) { if (!eat(';')) { do { const v = declr(INT, false, false); pr.vars.push(v); pr.order.push({ v }) } while (eat(',')); need(';') } return } p = q }
    if ((at('struct') || at('class')) && at(';', 2)) { p++; const nm = ident(); types.set(nm, { k: 'obj', name: nm }); need(';'); return }
    if ((at('struct') || at('class')) && (at('{', 1) || at('{', 2) || at(':', 2))) { p++; const nm = structDecl(); if (!eat(';')) { if (cur().t !== 'id' && !at('*')) need(';'); do { const v = declr({ k: 'obj', name: nm }, false, false); pr.vars.push(v); pr.order.push({ v }) } while (eat(',')); need(';') } return }
    if (at('template')) fail('template tanımları desteklenmiyor.')
    if (cur().t === 'id' && pr.classes.has(cur().v) && at('::', 1) && at(cur().v, 2)) { const cls = ident(); p += 2; const f: Func = { name: '', ret: { k: 'void' }, ps: params(), body: null, n: cur().n, cls }; ctorRest(f); setM(cls, f); return }
    if (!isType()) { const t = cur(); if (t.v === '}') fail('Fazladan } var.', 'Açılmamış bir bloğu kapatıyorsun.'); if (t.t === 'id' && at('(', 1)) fail(`"${t.v}" çağrısı işlevlerin dışında.`, 'Bu satırı setup() ya da loop() içine taşı; işlev tanımıysa önüne void yaz.'); if (t.t === 'id' && toks[p + 1]?.t === 'id') fail(`"${t.v}" adında bir tür yok.`, libHint(t.v)); if (['if', 'for', 'while', 'digitalWrite'].includes(t.v) || at('=', 1)) fail('Bu satır işlevlerin dışında kalmış.', 'Kod setup() ya da loop() içinde olmalı; yukarıda fazladan } olabilir.'); fail(`Beklenmeyen ${desc(t)}.`) }
    const n0 = cur().n, t = baseType(), st = fStatic, ct = fConst, q = p, t2 = ptrs(t), rr = eat('&')
    if (cur().t === 'id') {
      let cls: string | undefined; if (pr.classes.has(cur().v) && at('::', 1)) { cls = ident(); p++ }
      if (at('(', 1) && (toks[p + 2].v === ')' || isType(2))) { const nm = ident(), ps = params(); while (eat('const')); const f: Func = { name: nm, ret: t2, ps, body: null, n: n0, cls, retRef: rr }; if (at('{')) f.body = block(); else { if (!at(';') ) need('{'); p++ } if (cls) setM(cls, f); else { const old = pr.funcs.findIndex(x => x.name === nm && x.ps.length === ps.length && JSON.stringify(x.ps.map(y => y.t)) === JSON.stringify(ps.map(y => y.t))); if (old >= 0) { if (pr.funcs[old].body && f.body) fail(`${nm}() iki kez tanımlanmış.`, `İlki ${pr.funcs[old].n}. satırda.`, n0); f.ps.forEach((a, i) => a.def ??= pr.funcs[old].ps[i].def); if (f.body) pr.funcs[old] = f } else pr.funcs.push(f) } return }
      if (cls) { const v = declr(t, false, false); const c = pr.classes.get(cls)!, o = c.fields.find(x => x.name === v.name); if (o) { o.init = v.init; o.args = v.args } need(';'); return }
    }
    p = q; do { const v = declr(t, st, ct); pr.vars.push(v); pr.order.push({ v }) } while (eat(',')); need(';')
  }
  const setM = (cls: string, f: Func) => { const c = pr.classes.get(cls)!, ay = (m: Func) => m.name === f.name && m.ps.length === f.ps.length, tam = c.methods.findIndex(m => ay(m) && !m.body && JSON.stringify(m.ps.map(x => x.t)) === JSON.stringify(f.ps.map(x => x.t))), i = tam >= 0 ? tam : c.methods.findIndex(ay); if (i < 0) fail(`${cls} sınıfında "${f.name || cls}" bildirimi yok.`); f.ps.forEach((a, k) => a.def ??= c.methods[i].ps[k].def); c.methods[i] = f }
  while (cur().t !== 'eof') top()
  return pr
}
