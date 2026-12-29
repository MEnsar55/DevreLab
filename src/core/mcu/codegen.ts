import type { BoardInfo, Diag } from '../types'
import { suggest } from '../dsl'
import { CodeError } from './lexer'
import { I, parseProgram, type Cls, type Ex, type Func, type Param, type St, type T, type Var } from './parser'
import { EK } from './kutuphane'
import { BUILTINS, CONSTS, GLOBALS, JSONT, LIBS, PRINTERS, SUPPORTED_HEADERS } from './libspec'

export interface PinUse { fn: string; pin: number; arg?: number; line: number }
export interface Compiled { js: string; diags: Diag[]; uses: PinUse[]; globals: { name: string; t: string }[]; ok: boolean; libs: Set<string>; py?: boolean }
interface V { js: string; t: T; c?: number; lv?: boolean; pure?: boolean; ref?: boolean; bit?: [string, string] }
interface Sym { js: string; t: T; c?: number; isRef?: boolean; konst?: boolean; f?: Func }
const FLT: T = { k: 'flt' }, DBL: T = { k: 'dbl' }, BOOL: T = { k: 'bool' }, STR: T = { k: 'str' }, VOID: T = { k: 'void' }, CH: T = { k: 'int', b: 8, s: true, ch: true }
export const tname = (t: T): string => t.k === 'int' ? (t.ch ? 'char' : (t.s ? '' : 'u') + 'int' + t.b) : t.k === 'flt' ? 'float' : t.k === 'dbl' ? 'double' : t.k === 'str' ? 'String' : t.k === 'ptr' ? tname(t.to) + '*' : t.k === 'arr' ? `${tname(t.of)}[${t.len ?? ''}]` : t.k === 'obj' || t.k === 'lib' ? t.name : t.k === 'fn' ? 'işlev' : t.k
const RT: Record<string, T> = { v: VOID, i: I(32), u: I(32, false), b: BOOL, f: FLT, S: STR, h: I(16), y: I(8, false), c: CH, p: { k: 'ptr', to: CH }, J: { k: 'lib', name: 'JsonVariant' }, K: { k: 'lib', name: 'WiFiClient' } }
const isNum = (t: T) => t.k === 'int' || t.k === 'flt' || t.k === 'dbl' || t.k === 'bool'
const isF = (t: T) => t.k === 'flt' || t.k === 'dbl'
const isCharP = (t: T) => (t.k === 'ptr' && t.to.k === 'int' && t.to.b === 8) || (t.k === 'arr' && t.of.k === 'int' && t.of.b === 8)
const TA = (t: T) => t.k === 'int' ? (t.b === 64 ? 'Float64Array' : (t.s ? 'Int' : 'Uint') + t.b + 'Array') : t.k === 'flt' ? 'Float32Array' : t.k === 'dbl' ? 'Float64Array' : t.k === 'bool' ? 'Uint8Array' : ''

export function compileSketch(src: string, bd: BoardInfo): Compiled {
  const diags: Diag[] = [], uses: PinUse[] = [], globals: { name: string; t: string }[] = [], usedLibs = new Set<string>()
  const INT = I(bd.intBits)
  const add = (sev: Diag['sev'], kod: string, line: number, msg: string, coz?: string, neden?: string) => { if (!diags.some(d => d.line === line && d.msg === msg)) diags.push({ sev, kod, msg, coz, neden, line, src: 'kod' }) }
  const fail = (m: string, n: number, c?: string): never => { throw new CodeError(m, n, c) }
  const bad = (): Compiled => ({ js: '', diags, uses, globals, ok: false, libs: usedLibs })
  let pr: ReturnType<typeof parseProgram>
  const td = new Date(), defs: Record<string, string> = { ARDUINO: '10819', __DATE__: `"${'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[td.getMonth()]} ${String(td.getDate()).padStart(2)} ${td.getFullYear()}"`, __TIME__: `"${td.toTimeString().slice(0, 8)}"`, [{ avr: '__AVR__', esp32: 'ESP32', esp32s2: 'ESP32', esp32s3: 'ESP32', esp32c3: 'ESP32', esp32c6: 'ESP32', esp8266: 'ESP8266', rpi: 'LINUX', ra4m1: 'ARDUINO_UNOR4_WIFI', rp2040: 'ARDUINO_ARCH_RP2040', stm32: 'ARDUINO_ARCH_STM32' }[bd.fam]]: '1' }
  try { pr = parseProgram(src, new Set(Object.keys(LIBS)), bd.intBits, defs) } catch (e: any) { if (e instanceof CodeError) { add('hata', 'KOD', e.line, e.message, e.coz); return bad() } throw e }
  for (const q of pr.includes) { const h = q.name.replace(/^.*\//, ''); if (!SUPPORTED_HEADERS.has(h) && !EK.has(h)) add('uyari', 'KUTUPHANE', q.line, `${q.name} kütüphanesi simülasyonda yok.`, 'Kütüphaneye ait komutlar hata verirse bu satır yüzündendir. Desteklenenler: ' + [...SUPPORTED_HEADERS].filter(x => /^[A-Z]/.test(x)).join(', ')) }

  // Değişkenlere atama yapılıyor mu? (sabit pin numaralarını derleme anında bilmek için)
  const assigned = new Set<string>(); const scan = (o: any) => { if (!o || typeof o !== 'object') return; if (Array.isArray(o)) { o.forEach(scan); return } if ((o.e === 'asg' && o.l.e === 'id')) assigned.add(o.l.v); if ((o.e === 'pre' || o.e === 'post') && o.x.e === 'id') assigned.add(o.x.v); if (o.e === 'un' && o.op === '&' && o.x.e === 'id') assigned.add(o.x.v); for (const k in o) if (k !== 't') scan(o[k]) }
  scan(pr.vars); scan(pr.funcs.map(f => f.body)); for (const c of pr.classes.values()) scan(c.methods.map(m => [m.body, m.inits]))
  const refArgs = (o: any) => { if (!o || typeof o !== 'object') return; if (Array.isArray(o)) return o.forEach(refArgs); if (o.e === 'call' && o.f.e === 'id') for (const f of pr.funcs) if (f.name === o.f.v) f.ps.forEach((p, i) => { if (p.ref && o.args[i]?.e === 'id') assigned.add(o.args[i].v) }); for (const k in o) if (k !== 't') refArgs(o[k]) }
  refArgs(pr.funcs.map(f => f.body))

  const G = new Map<string, Sym>(), scopes: Map<string, Sym>[] = []; let cls: Cls | null = null, fn: Func | null = null, nodes = 0
  const hoist: string[] = []; let uid = 0
  for (const [k, v] of Object.entries(CONSTS)) G.set(k, { js: String(v), t: INT, c: v, konst: true })
  for (const [k, v] of Object.entries(bd.consts)) G.set(k, { js: String(v), t: INT, c: v, konst: true })
  G.set('NAN', { js: 'NaN', t: FLT }); G.set('INFINITY', { js: 'Infinity', t: FLT })
  if (bd.led === undefined && !('LED_BUILTIN' in bd.consts)) G.delete('LED_BUILTIN')
  for (const [k, v] of pr.enums) G.set(k, { js: String(v), t: INT, c: v, konst: true })
  for (const [k, l] of Object.entries(GLOBALS)) G.set(k, { js: `R.o.${k}`, t: { k: 'lib', name: l } })
  const find = (n: string): Sym | undefined => { for (let i = scopes.length - 1; i >= 0; i--) { const s = scopes[i].get(n); if (s) return s } for (let c = cls; c; c = c.base ? pr.classes.get(c.base) ?? null : null) { const f = c.fields.find(f => f.name === n); if (f) return { js: f.isStatic ? `C_${c.name}.f_${n}` : `this.f_${n}`, t: f.t } } if (/^B[01]{1,8}$/.test(n) && !G.has(n)) { const v = parseInt(n.slice(1), 2); return { js: String(v), t: INT, c: v, konst: true } } return G.get(n) }

  // ---- tür dönüşümleri
  const fits = (a: T, b: T) => a.k === 'int' && b.k === 'int' && ((a.b === b.b && a.s === b.s) || (a.b < b.b && (b.s || !a.s)))
  const wrap = (js: string, t: T, quiet = false): string => { if (t.k !== 'int') return js; switch (t.b) { case 8: return t.s ? `(${js}<<24>>24)` : `(${js}&255)`; case 16: return t.s ? (quiet ? `(${js}<<16>>16)` : `R.W(${js})`) : `(${js}&65535)`; case 32: return t.s ? `(${js}|0)` : `(${js}>>>0)`; default: return `Math.trunc(${js})` } }
  const wrapC = (v: number, t: T): number => { if (t.k !== 'int') return v; v = Math.trunc(v); if (t.b === 64) return v; const m = 2 ** t.b; v = ((v % m) + m) % m; return t.s && v >= m / 2 ? v - m : v }
  const isObj = (t: T) => t.k === 'obj' || t.k === 'lib'
  function cv(x: V, to: T, n: number): string {
    const f = x.t
    if (to.k === 'auto') return x.js
    if (f.k === 'void') fail('Bu işlev değer döndürmüyor (void), sonucu kullanılamaz.', n)
    if (isJ(f) && to.k !== 'lib') { switch (to.k) { case 'str': return `R.js(${x.js})`; case 'ptr': return `R.L(R.js(${x.js}))`; case 'bool': return `R.jb(${x.js})`; case 'flt': return `Math.fround(R.jn(${x.js}))`; case 'dbl': return `R.jn(${x.js})`; case 'int': return wrap(`Math.trunc(R.jn(${x.js}))`, to, true) } }
    switch (to.k) {
      case 'str': if (f.k === 'str') return x.js; if (isCharP(f)) return `R.cs(${cv(x, { k: 'ptr', to: CH }, n)})`; if (f.k === 'int' && f.ch) return `String.fromCharCode(${x.js}&255)`; if (isF(f)) return `(${x.js}).toFixed(2)`; if (f.k === 'bool') return `(${x.js}?'1':'0')`; if (f.k === 'int') return `String(${x.js})`; break
      case 'bool': if (f.k === 'bool') return x.js; if (isNum(f)) return `(${x.js}!=0)`; if (f.k === 'ptr' || f.k === 'fn') return `(${x.js}!=null)`; if (f.k === 'arr') return 'true'; if (f.k === 'lib') return `R.ok(${x.js})`; break
      case 'int':
        if (x.c !== undefined) { const v = wrapC(x.c, to); if (v !== Math.trunc(x.c) && !(to.b === 8) && f.k === 'int' && !(!to.s && x.c < 0)) add('uyari', 'TASMA', n, `${x.c} sayısı ${tname(to)} türüne sığmaz, ${v} olur.`, bd.intBits === 16 ? 'Bu kartta int -32768…32767 arasıdır. long veya unsigned long kullan.' : 'Daha büyük bir tür kullan.'); return String(v) }
        if (f.k === 'bool') return `(${x.js}?1:0)`; if (f.k === 'int') return fits(f, to) ? x.js : wrap(x.js, to, to.b === 16 && to.s && f.b === 16); if (isF(f)) return to.b === 32 && to.s ? `R.f2i(${x.js})` : wrap(`Math.trunc(${x.js})`, to); if (f.k === 'ptr' || f.k === 'arr') fail(`${tname(f)} değeri ${tname(to)} türüne atanamaz.`, n, isCharP(f) ? 'Tek karakter için tek tırnak kullan: \'A\'. Metni sayıya çevirmek için atoi() veya toInt() kullan.' : undefined); break
      case 'flt': case 'dbl': if (x.c !== undefined) return String(to.k === 'flt' ? Math.fround(x.c) : x.c); if (f.k === 'bool') return `(${x.js}?1:0)`; if (f.k === 'int') return to.k === 'flt' && f.b >= 32 ? `Math.fround(${x.js})` : x.js; if (f.k === 'flt') return x.js; if (f.k === 'dbl') return to.k === 'flt' ? `Math.fround(${x.js})` : x.js; break
      case 'ptr': if (f.k === 'arr') return `new R.P(${x.js},0)`; if (f.k === 'ptr') return x.js; if (f.k === 'int') return x.c === 0 ? 'null' : fail(`Sayı bir işaretçiye (${tname(to)}) atanamaz.`, n); if (f.k === 'str') return fail('String doğrudan char* olarak kullanılamaz.', n, 'metin.c_str() kullan.'); break
      case 'fn': if (f.k === 'fn') return x.js; if (f.k === 'ptr') return x.js; break
      case 'obj': if (f.k === 'obj') { if (f.name !== to.name && !sub(f.name, to.name)) break; return x.lv ? `${x.js}.$copy()` : x.js } break
      case 'lib': if (f.k === 'lib') return x.js; break
      case 'arr': if (f.k === 'arr') return x.js; break
    }
    return fail(`Tür uyuşmuyor: ${tname(f)} değeri ${tname(to)} olarak kullanılamaz.`, n)
  }
  const isJ = (t: T) => t.k === 'lib' && JSONT.has(t.name)
  const sub = (a: string, b: string): boolean => { for (let c = pr.classes.get(a); c; c = c.base ? pr.classes.get(c.base) : undefined) if (c.name === b) return true; return false }
  const num = (x: V, n: number): string => x.t.k === 'bool' ? (x.c !== undefined ? String(x.c) : `(${x.js}?1:0)`) : isNum(x.t) ? x.js : fail(`${tname(x.t)} türü sayı olarak kullanılamaz.`, n, x.t.k === 'arr' ? 'Dizinin bir elemanını seç: dizi[0]' : undefined)
  const prom = (t: T): T => t.k === 'int' ? (t.b < bd.intBits ? INT : t) : t.k === 'bool' ? INT : t
  const common = (a: T, b: T): T => { if (a.k === 'dbl' || b.k === 'dbl') return DBL; if (isF(a) || isF(b)) return FLT; const x = prom(a) as any, y = prom(b) as any; if (x.b !== y.b) return x.b > y.b ? x : y; return I(x.b, x.s && y.s) }

  // ---- ifadeler
  const ex = (e: Ex): V => { nodes++; switch (e.e) {
    case 'num': return { js: e.v < 0 || Object.is(e.v, -0) ? `(${e.v})` : String(e.v), t: e.t, c: e.v }
    case 'bool': return { js: String(e.v), t: BOOL, c: e.v ? 1 : 0 }
    case 'str': return { js: `R.L(${JSON.stringify(e.v)})`, t: { k: 'ptr', to: CH }, pure: true }
    case 'null': return { js: 'null', t: { k: 'ptr', to: VOID } }
    case 'par': { const x = ex(e.x); return { ...x, js: x.lv ? x.js : `(${x.js})` } }
    case 'this': return { js: 'R.op(this)', t: { k: 'ptr', to: { k: 'obj', name: cls?.name ?? '' } } }
    case 'comma': { const a = ex(e.a), b = ex(e.b); return { js: `(${a.js},${b.js})`, t: b.t } }
    case 'id': return ident(e)
    case 'tern': { const c = cv(ex(e.c), BOOL, e.n), a = ex(e.a), b = ex(e.b); let t: T; if (a.t.k === 'str' || b.t.k === 'str') t = STR; else if (isNum(a.t) && isNum(b.t)) t = a.t.k === 'bool' && b.t.k === 'bool' ? BOOL : JSON.stringify(a.t) === JSON.stringify(b.t) ? a.t : common(a.t, b.t); else t = a.t.k === 'arr' ? { k: 'ptr', to: a.t.of } : a.t; if (t.k === 'void') return { js: `(${c}?${a.js}:${b.js})`, t }; return { js: `(${c}?${cv({ ...a, lv: false }, t, e.n)}:${cv({ ...b, lv: false }, t, e.n)})`, t } }
    case 'cast': { const x = ex(e.x); if (e.t.k === 'void') return { js: x.js, t: VOID }; if (e.t.k === 'ptr') return { js: x.t.k === 'arr' ? cv(x, { k: 'ptr', to: x.t.of }, e.n) : x.js, t: e.t }; if (e.t.k === 'int' && x.t.k === 'ptr') return { js: '1', t: e.t }; if (x.c !== undefined && isNum(e.t)) { const c = e.t.k === 'int' ? wrapC(x.c, e.t) : x.c; return { js: `(${c})`, t: e.t, c } } if (e.t.k === 'int' && x.t.k === 'int') return { js: fits(x.t, e.t) ? x.js : wrap(x.js, e.t, true), t: e.t }; return { js: cv(x, e.t, e.n), t: e.t } }
    case 'ctor': return ctor(e.t, e.args, e.n)
    case 'sizeT': return { js: String(szof(e.t, e.n)), t: I(bd.intBits, false), c: szof(e.t, e.n) }
    case 'sizeE': { const x = ex(e.x); const s = e.x.e === 'str' ? e.x.v.length + 1 : szof(x.t, e.n); return { js: String(s), t: I(bd.intBits, false), c: s } }
    case 'un': return unary(e)
    case 'pre': case 'post': return incdec(e)
    case 'bin': return binary(e)
    case 'asg': return assign(e)
    case 'idx': return index(e)
    case 'mem': return member(e)
    case 'call': return call(e)
    case 'new': { const x = ctor(e.t, e.args, e.n); return { js: `new R.P([${x.js}],0)`, t: { k: 'ptr', to: e.t } } }
    case 'newA': return { js: `new R.P(${isObj(e.t) || !TA(e.t) ? `Array.from({length:${ex(e.len).js}},()=>${zero(e.t, e.n)})` : `new ${TA(e.t)}(${ex(e.len).js})`},0)`, t: { k: 'ptr', to: e.t } }
    case 'lam': { const f: Func = { name: '', ret: VOID, ps: e.ps, body: e.body, n: e.n }; return { js: `(function*(${plist(e.ps)}){${body(f)}})`, t: { k: 'fn', ret: VOID, ps: [] } } }
    case 'jas': { const x = ex(e.o); if (!isJ(x.t)) fail(`.${e.m}<…>() yalnızca JSON değerlerinde kullanılır.`, e.n); return e.m === 'is' ? { js: `R.jis(${x.js},'${e.t.k}')`, t: BOOL } : isJ(e.t) ? { js: x.js, t: e.t } : { js: cv(x, e.t, e.n), t: e.t } }
    case 'list': return fail('Burada { } listesi kullanılamaz.', e.n)
  } return fail('Desteklenmeyen ifade.', e.n) }
  const szof = (t: T, n: number): number => t.k === 'int' ? t.b / 8 : t.k === 'flt' ? 4 : t.k === 'dbl' ? 8 : t.k === 'bool' ? 1 : t.k === 'ptr' || t.k === 'fn' ? bd.intBits / 8 : t.k === 'arr' ? (t.len ?? fail('Dizi boyutu bilinmiyor.', n)) * szof(t.of, n) : t.k === 'obj' ? pr.classes.get(t.name)!.fields.reduce((s, f) => s + szof(f.t, n), 0) : t.k === 'str' ? 6 : 1
  function ident(e: Ex): V {
    if (e.scope && pr.classes.has(e.scope)) { const f = pr.classes.get(e.scope)!.fields.find(f => f.name === e.v); if (f) return { js: `C_${e.scope}.f_${e.v}`, t: f.t, lv: true } }
    const s = find(e.v)
    if (s) { if (s.t.k === 'lib') usedLibs.add(s.t.name); if (s.isRef) return { js: s.js + '.v', t: s.t, lv: true, ref: true }; return { js: s.js, t: s.t, c: s.c, lv: s.c === undefined, pure: true } }
    const f = pr.funcs.find(f => f.name === e.v); if (f) return { js: fname(f), t: { k: 'fn', ret: f.ret, ps: f.ps.map(p => p.t) }, pure: true }
    if (BUILTINS[e.v]) return fail(`${e.v} bir işlev; parantezle çağır: ${e.v}(...)`, e.n)
    const names = [...scopes.flatMap(s => [...s.keys()]), ...G.keys(), ...pr.funcs.map(f => f.name)], g = suggest(e.v, names)
    if (e.v === 'LED_BUILTIN') return fail('Bu kartın normal bir LED_BUILTIN pini yok.', e.n, 'Harici bir LED bağla ve pin numarasını yaz.')
    return fail(`"${e.v}" tanımlanmamış.`, e.n, g ? `Bunu mu demek istedin: ${g}` : 'Kullanmadan önce tanımla. Örnek: int ' + e.v + ' = 0;')
  }
  function lval(x: V, n: number) { if (!x.lv) fail('Bu ifadeye değer atanamaz.', n, 'Karşılaştırma için == kullan.') }
  function unary(e: Ex): V {
    if (e.op === '&') { const x = ex(e.x); return { js: addr(x, e.x, e.n), t: x.t.k === 'fn' ? x.t : { k: 'ptr', to: x.t.k === 'arr' ? x.t.of : x.t } } }
    const x = ex(e.x)
    if (e.op === '*') { if (x.t.k === 'arr') return { js: x.js + '[0]', t: x.t.of, lv: true }; if (x.t.k === 'fn') return x; if (x.t.k !== 'ptr') fail('* yalnızca işaretçilerde kullanılır.', e.n); return { js: x.js + '.v', t: (x.t as any).to, lv: true } }
    if (e.op === '!') { const b = cv(x, BOOL, e.n); return { js: `(!${b})`, t: BOOL, c: x.c !== undefined ? +!x.c : undefined } }
    const t = prom(x.t), v = num(x, e.n); if (e.op === '+') return { js: v, t, c: x.c }
    if (e.op === '-') return x.c !== undefined ? { js: `(${-x.c})`, t: x.c === 32768 && bd.intBits === 16 ? INT : t, c: -x.c } : { js: isF(t) ? `(-${v})` : t.k === 'int' && t.b === 16 && t.s ? `(-${v})` : wrap(`(-${v})`, t), t }
    if (isF(t)) fail('~ ondalıklı sayılarda kullanılmaz.', e.n); return { js: wrap(`(~${v})`, t, true), t, c: x.c !== undefined ? wrapC(~x.c, t) : undefined }
  }
  function addr(x: V, e: Ex, n: number): string { while (e.e === 'par') e = e.x; if (x.t.k === 'fn') return x.js; if (isObj(x.t)) return `R.op(${x.js})`; if (x.t.k === 'arr') return `new R.P(${x.js},0)`; if (x.ref) return x.js.slice(0, -2); if (e.e === 'idx') { const a = ex(e.a), i = num(ex(e.i), n); return a.t.k === 'arr' ? `new R.P(${a.js},${i})` : `${a.js}.add(${i})` } if (e.e === 'un' && e.op === '*') return ex(e.x).js; lval(x, n); return `R.vp(()=>${x.js},_=>{${x.js}=_})` }
  function incdec(e: Ex): V {
    const x = ex(e.x); lval(x, e.n); const d = e.op === '++' ? 1 : -1
    if (x.t.k === 'ptr') return e.e === 'pre' ? { js: `(${x.js}=${x.js}.add(${d}))`, t: x.t } : { js: `R.pi(${x.js},${x.js}=${x.js}.add(${d}))`, t: x.t }
    if (!isNum(x.t) || x.t.k === 'bool') fail(`${e.op} bu türde kullanılamaz.`, e.n)
    if (/yield|\+\+|--/.test(x.js)) fail('Bu ifade çok karmaşık, iki satıra böl.', e.n)
    const w = wrap(`${x.js}+(${d})`.replace('+(1)', '+1').replace('+(-1)', '-1'), x.t); return e.e === 'pre' ? { js: `(${x.js}=${w})`, t: x.t } : { js: `R.pi(${x.js},${x.js}=${w})`, t: x.t }
  }
  /** 8 bit AVR'de donanımda olmayan işlemlerin süresi (us, 16 MHz): ondalıklı sayı, bölme, 32 bit */
  const sure = (op: string, p: T, q: T) => { if (isF(p) || isF(q)) return op === '/' ? 30 : op === '*' ? 9 : '+-'.includes(op) ? 7.5 : 4; const u = (common(p, q) as any).b === 32; return op === '/' || op === '%' ? (u ? 38 : 14) : op === '*' ? (u ? 5 : 0.6) : u ? 0.25 : 0 }
  function arith(op: string, a: V, b: V, n: number): V {
    if (isJ(a.t) || isJ(b.t)) { if (op === '|') return b.t.k === 'ptr' ? { js: `R.jor(${a.js},${cv(b, STR, n)},'s')`, t: STR } : { js: `R.jor(${a.js},${b.js},'n')`, t: b.t }; const t: T = isJ(a.t) ? (isJ(b.t) ? FLT : b.t) : a.t, h: T = t.k === 'ptr' || t.k === 'arr' ? STR : t.k === 'int' ? DBL : t, q = (v: V): V => isJ(v.t) ? { js: cv(v, h, n), t: h } : v; return arith(op, q(a), q(b), n) }
    if (a.t.k === 'str' || b.t.k === 'str') { if (op === '+') return { js: `(${cv(a, STR, n)}+${cv(b, STR, n)})`, t: STR }; if (['==', '!=', '<', '>', '<=', '>='].includes(op)) return { js: `(${cv(a, STR, n)}${op === '==' ? '===' : op === '!=' ? '!==' : op}${cv(b, STR, n)})`, t: BOOL }; fail(`String ile ${op} kullanılamaz.`, n) }
    if (op === '&&' || op === '||') return { js: `(${cv(a, BOOL, n)}${op}${cv(b, BOOL, n)})`, t: BOOL, c: a.c !== undefined && b.c !== undefined ? +(op === '&&' ? !!(a.c && b.c) : !!(a.c || b.c)) : undefined }
    const pa = a.t.k === 'ptr' || a.t.k === 'arr', pb = b.t.k === 'ptr' || b.t.k === 'arr'
    if (pa || pb) {
      const P = (x: V) => x.t.k === 'arr' ? `new R.P(${x.js},0)` : x.js
      if (op === '==' || op === '!=') { if (isCharP(a.t) && isCharP(b.t)) add('uyari', 'METIN_KARSILASTIRMA', n, 'char dizileri == ile karşılaştırılamaz; adresler karşılaştırılır.', 'strcmp(a, b) == 0 kullan ya da String türüne geç.'); return { js: `(${op === '!=' ? '!' : ''}R.peq(${P(a)},${P(b)}))`, t: BOOL } }
      if (pa && pb) { if (op === '-') return { js: `(${P(a)}.i-${P(b)}.i)`, t: INT }; if (op === '+' ) fail('İki metin + ile doğrudan birleştirilemez.', n, 'İlkini String yap: String("...") + "..."'); return { js: `(${P(a)}.i${op}${P(b)}.i)`, t: BOOL } }
      const [p, i] = pa ? [a, b] : [b, a]; if (op !== '+' && op !== '-') fail('İşaretçi ile bu işlem yapılamaz.', n); if (isCharP(p.t) && !p.lv && /R\.L\(/.test(p.js) && i.c === undefined) add('uyari', 'METIN_TOPLAMA', n, 'Metin + sayı birleştirme yapmaz, metnin başını atlar.', 'String("...") + sayi yaz.'); return { js: `${P(p)}.add(${op === '-' ? '-' : ''}${num(i, n)})`, t: p.t.k === 'arr' ? { k: 'ptr', to: p.t.of } : p.t }
    }
    const x = num(a, n), y = num(b, n), K = a.c !== undefined && b.c !== undefined
    if (!K && bd.fam === 'avr') nodes += sure(op, a.t, b.t) / 0.125
    if (op === '<<' || op === '>>') { if (isF(a.t) || isF(b.t)) fail(`${op} ondalıklı sayılarda kullanılmaz.`, n); const t = prom(a.t) as any; if (K) { const c = wrapC(op === '<<' ? a.c! * 2 ** b.c! : Math.floor(a.c! / 2 ** b.c!), t); return { js: `(${c})`, t, c } } return { js: t.b === 64 ? (op === '<<' ? `(${x}*2**${y})` : `Math.floor(${x}/2**${y})`) : op === '>>' ? (t.s ? `(${x}>>${y})` : `(${x}>>>${y})`) : wrap(`(${x}<<${y})`, t, true), t } }
    const t = common(a.t, b.t)
    if (['==', '!=', '<', '>', '<=', '>='].includes(op)) { const c = K ? +({ '==': a.c === b.c, '!=': a.c !== b.c, '<': a.c! < b.c!, '>': a.c! > b.c!, '<=': a.c! <= b.c!, '>=': a.c! >= b.c! } as any)[op] : undefined; const q = (v: V, s: string) => t.k === 'int' && !t.s && v.t.k === 'int' && v.t.s && v.c === undefined ? wrap(s, t, true) : s; return { js: `(${q(a, x)}${op}${q(b, y)})`, t: BOOL, c } }
    if ('&|^'.includes(op)) { if (isF(t)) fail(`${op} ondalıklı sayılarda kullanılmaz.`, n, '&& veya || mı demek istedin?'); return { js: wrap(`(${x}${op}${y})`, t, true), t, c: K ? wrapC(op === '&' ? a.c! & b.c! : op === '|' ? a.c! | b.c! : a.c! ^ b.c!, t) : undefined } }
    if (op === '%' && isF(t)) fail('% yalnızca tam sayılarda kullanılır.', n, 'Ondalıklı için fmod(a, b) kullan.')
    if (K && !(b.c === 0 && '/%'.includes(op))) { let c = op === '+' ? a.c! + b.c! : op === '-' ? a.c! - b.c! : op === '*' ? a.c! * b.c! : op === '/' ? a.c! / b.c! : a.c! % b.c!; if (t.k === 'int') { c = Math.trunc(c); const w = wrapC(c, t); if (w !== c && t.s) add('uyari', 'TASMA', n, `${a.c} ${op} ${b.c} = ${c}, ${tname(t)} sınırını aşıyor ve ${w} oluyor.`, `Sayının sonuna L veya UL ekle: ${a.c}UL ${op} ${b.c}`, 'Bu kartta int 16 bittir (en fazla 32767).'); c = w } return { js: `(${c})`, t, c } }
    if (isF(t)) { const r = `(${x}${op}${y})`; return { js: t.k === 'flt' ? `Math.fround${r}` : r, t } }
    if (op === '/') return { js: wrap(`R.div(${x},${y})`, t, true), t }; if (op === '%') return { js: `R.mod(${x},${y})`, t }
    const u = t as any; if (op === '*' && u.b === 32) return { js: u.s ? `Math.imul(${x},${y})` : `(Math.imul(${x},${y})>>>0)`, t }
    return { js: wrap(`(${x}${op}${y})`, t), t }
  }
  const binary = (e: Ex): V => { const a = ex(e.l), b = ex(e.r); if (e.op === '/' && a.c !== undefined && b.c !== undefined && a.t.k === 'int' && b.t.k === 'int' && b.c && a.c % b.c && Math.abs(a.c) < Math.abs(b.c)) add('uyari', 'TAM_BOLME', e.n, `${a.c}/${b.c} tam sayı bölmesidir, sonuç 0 olur.`, `Ondalıklı sonuç için ${a.c}.0/${b.c} yaz.`); if (e.op === '/' && b.c === 0 && b.t.k !== 'flt') add('hata', 'SIFIRA_BOLME', e.n, 'Sıfıra bölme.'); return arith(e.op, a, b, e.n) }
  function assign(e: Ex): V {
    const l = ex(e.l); if (isJ(l.t) && e.l.e === 'idx') { if (e.op !== '=') fail('JSON değerinde yalnızca = kullanılabilir.', e.n); const r = ex(e.r); return { js: `${l.js}.$set(${isJ(r.t) ? `${r.js}.$get()` : isCharP(r.t) ? cv(r, STR, e.n) : r.js})`, t: l.t } }
    if (l.c !== undefined) fail('Sabit bir değere atama yapılamaz.', e.n, 'Karşılaştırma için == kullan; değişecekse const sözcüğünü kaldır.'); lval(l, e.n)
    if (l.t.k === 'arr') fail('Diziye doğrudan atama yapılamaz.', e.n, isCharP(l.t) ? 'strcpy(dizi, "metin") kullan ya da String türüne geç.' : 'Elemanları tek tek ata.')
    if (e.op === '=') { if (e.r.e === 'list') return { js: `(${l.js}=${init(l.t, e.r, e.n)})`, t: l.t }; const r = ex(e.r); if (l.t.k === 'obj') return { js: r.t.k === 'obj' ? `${l.js}.$set(${r.js})` : cv(r, l.t, e.n), t: l.t, lv: true }; return { js: `(${l.js}=${cv(r, l.t, e.n)})`, t: l.t } }
    const op = e.op.slice(0, -1), r = ex(e.r)
    if (/yield|\+\+|--|R\.pi/.test(l.js)) fail('Bu atama çok karmaşık, iki satıra böl.', e.n)
    return { js: `(${l.js}=${cv({ ...arith(op, { ...l, lv: l.lv }, r, e.n), c: undefined }, l.t, e.n)})`, t: l.t }
  }
  function index(e: Ex): V {
    const a = ex(e.a), iv = ex(e.i); if (isJ(a.t)) return { js: `${a.js}.$at(${isCharP(iv.t) || iv.t.k === 'str' ? cv(iv, STR, e.n) : num(iv, e.n)})`, t: { k: 'lib', name: 'JsonVariant' } }
    const i = num(iv, e.n)
    if (a.t.k === 'arr') { if (a.t.len !== undefined && iv.c !== undefined && (iv.c < 0 || iv.c >= a.t.len)) add('hata', 'DIZI_SINIRI', e.n, `Dizinin ${a.t.len} elemanı var; [${iv.c}] sınırın dışında.`, `Geçerli numaralar 0…${a.t.len - 1}.`); return { js: a.t.len !== undefined ? `${a.js}[${iv.c !== undefined && iv.c >= 0 && iv.c < a.t.len ? iv.c : `R.ix(${i},${a.t.len})`}]` : `${a.js}[${i}]`, t: a.t.of, lv: true } }
    if (a.t.k === 'ptr') return { js: `${a.js}.add(${i}).v`, t: a.t.to, lv: true }
    if (a.t.k === 'str') return { js: `R.sc(${a.js},${i})`, t: CH }
    return fail('[ ] yalnızca dizilerde kullanılır.', e.n)
  }
  const STRM: Record<string, [T, (s: string, a: string[]) => string, string, boolean?]> = {
    length: [I(bd.intBits, false), s => `${s}.length`, ''], toString: [STR, (s: string) => s, ''] as any, charAt: [CH, (s, a) => `R.sc(${s},${a[0]})`, 'n'], toInt: [I(32), s => `R.atoi(${s})`, ''], toFloat: [FLT, s => `R.atof(${s})`, ''], toDouble: [FLT, s => `R.atof(${s})`, ''], isEmpty: [BOOL, s => `(${s}==='')`, ''],
    substring: [STR, (s, a) => `${s}.substring(${a})`, 'nN'], indexOf: [INT, (s, a) => `${s}.indexOf(${a})`, 'sN'], lastIndexOf: [INT, (s, a) => `${s}.lastIndexOf(${a})`, 's'], startsWith: [BOOL, (s, a) => `${s}.startsWith(${a})`, 'sN'], endsWith: [BOOL, (s, a) => `${s}.endsWith(${a})`, 's'], equals: [BOOL, (s, a) => `(${s}===${a[0]})`, 's'], equalsIgnoreCase: [BOOL, (s, a) => `(${s}.toLowerCase()===${a[0]}.toLowerCase())`, 's'], compareTo: [INT, (s, a) => `R.scmp(${s},${a[0]})`, 's'], c_str: [{ k: 'ptr', to: CH }, s => `R.L(${s})`, ''], reserve: [BOOL, () => 'true', 'n'], toCharArray: [VOID, (s, a) => `R.s2a(${s},${a})`, 'pnN'], getBytes: [VOID, (s, a) => `R.s2a(${s},${a})`, 'pnN'],
    trim: [VOID, s => `${s}.trim()`, '', true], toUpperCase: [VOID, s => `${s}.toUpperCase()`, '', true], toLowerCase: [VOID, s => `${s}.toLowerCase()`, '', true], replace: [VOID, (s, a) => `${s}.replaceAll(${a})`, 'ss', true], concat: [BOOL, (s, a) => `${s}+${a[0]}`, 's', true], remove: [VOID, (s, a) => `R.srem(${s},${a})`, 'nN', true], setCharAt: [VOID, (s, a) => `R.sset(${s},${a})`, 'nn', true],
  }
  function member(e: Ex): V {
    let o = ex(e.o); if (e.arrow) { if (o.t.k !== 'ptr') fail('-> yalnızca işaretçilerde kullanılır.', e.n, 'Nokta (.) kullan.'); o = { js: e.o.e === 'this' ? 'this' : o.js + '.v', t: (o.t as any).to } } else if (o.t.k === 'ptr') fail('İşaretçide nokta yerine -> kullanılır.', e.n)
    if (o.t.k !== 'obj') fail(`${tname(o.t)} türünün "${e.m}" üyesi yok.`, e.n)
    for (let c = pr.classes.get((o.t as any).name); c; c = c.base ? pr.classes.get(c.base) : undefined) { const f = c.fields.find(f => f.name === e.m); if (f) return { js: `${o.js}.f_${e.m}`, t: f.t, lv: true } }
    const c = pr.classes.get((o.t as any).name)!; return fail(`${c.name} içinde "${e.m}" yok.`, e.n, 'Üyeler: ' + c.fields.map(f => f.name).join(', '))
  }
  const argList = (ps: Param[], as: Ex[], n: number, nm: string): string => {
    const min = ps.filter(p => !p.def).length; if (as.length < min || as.length > ps.length) fail(`${nm}() ${ps.length === min ? min : min + '-' + ps.length} parametre ister, ${as.length} verilmiş.`, n)
    return ps.map((p, i) => { const a = as[i] ?? p.def!; if (a.e === 'list') return init(p.t, a, n); const x = ex(a); if (p.ref && !isObj(p.t)) { if (x.lv && JSON.stringify(x.t) === JSON.stringify(p.t)) return addr(x, a, n); return `R.op(${cv(x, p.t, n)})` } if (p.ref) return x.js; return cv(x, p.t, n) }).join(',')
  }
  const fname = (f: Func) => `F_${f.name}_${f.ps.length}` + (pr.funcs.filter(g => g.name === f.name && g.ps.length === f.ps.length).length > 1 ? '_' + pr.funcs.indexOf(f) : '')
  /** Aynı sayıda parametreli sınıf işlevlerini ayıran ek */
  const mek = (m: Func, c?: Cls | null) => { const k = c?.methods.filter(x => x.name === m.name && x.ps.length === m.ps.length) ?? []; return m.ps.length + (k.length > 1 && k.indexOf(m) > 0 ? '_' + k.indexOf(m) : '') }
  const pick = (fs: Func[], as: Ex[]): Func => { const c = fs.filter(f => as.length <= f.ps.length && as.length >= f.ps.filter(p => !p.def).length); if (c.length <= 1) return c[0] ?? fs[0]; const n0 = nodes, ts = as.map(a => a.e === 'list' ? null : ex(a).t); nodes = n0; let b = c[0], bs = -1; for (const f of c) { let s = 0; ts.forEach((t, i) => { const p = f.ps[i].t; if (t && JSON.stringify(t) === JSON.stringify(p)) s += 3; else if (t && (t.k === p.k || t.k === 'flt' && p.k === 'dbl' || t.k === 'bool' && p.k === 'int' && p.b >= 16)) s += 2; else if (t && isNum(t) && isNum(p)) s += 1 }); if (s > bs) { bs = s; b = f } } return b }
  function bargs(spec: string, as: Ex[], n: number, nm: string): string[] {
    const min = spec.replace(/[A-Z]/g, '').length; const all = spec.length
    if (as.length < min || as.length > all) fail(`${nm}() ${min === all ? min : min + '-' + all} parametre ister, ${as.length} verilmiş.`, n)
    return as.map((a, i) => { const k = spec[i].toLowerCase(), x = ex(a); switch (k) { case 'n': return x.t.k === 'ptr' || x.t.k === 'arr' ? fail(`${nm}() ${i + 1}. parametresi sayı olmalı.`, n) : num(x, n); case 's': return cv(x, STR, n); case 'p': return x.t.k === 'arr' ? cv(x, { k: 'ptr', to: x.t.of }, n) : x.t.k === 'ptr' || x.t.k === 'fn' ? x.js : isObj(x.t) ? x.js : fail(`${nm}() ${i + 1}. parametresi dizi veya işaretçi olmalı.`, n); case 'q': return x.t.k === 'arr' ? cv(x, { k: 'ptr', to: x.t.of }, n) : x.js; case 'f': return x.t.k === 'fn' ? x.js : fail(`${nm}() ${i + 1}. parametresi işlev adı olmalı.`, n, 'Parantezsiz yaz: attachInterrupt(..., islevAdi, ...)'); default: return isCharP(x.t) ? `R.cs(${cv(x, { k: 'ptr', to: CH }, n)})` : x.t.k === 'arr' ? cv(x, { k: 'ptr', to: x.t.of }, n) : x.js } })
  }
  const PINFN = new Set(['pinMode', 'digitalWrite', 'digitalRead', 'analogRead', 'analogWrite', 'tone', 'noTone', 'pulseIn', 'ledcAttach', 'ledcAttachPin', 'dacWrite', 'touchRead', 'analogReadMilliVolts'])
  function call(e: Ex): V {
    const n = e.n, as: Ex[] = e.args
    if (e.f.e === 'mem') return mcall(e)
    if (e.f.e === 'id' && e.f.scope && pr.classes.has(e.f.scope)) { const c = pr.classes.get(e.f.scope)!, ms = c.methods.filter(m => m.name === e.f.v); if (ms.length) { const m = pick(ms, as); return { js: `(yield* C_${c.name}.prototype.m_${m.name}_${mek(m, c)}.call(${cls ? 'this' : `C_${c.name}.prototype`},${argList(m.ps, as, n, e.f.v)}))`, t: m.ret } } }
    if (e.f.e === 'id' && !e.f.scope) {
      const nm: string = e.f.v, loc = find(nm)
      if (loc && loc.t.k === 'fn') return { js: `(yield* ${loc.js}${loc.isRef ? '.v' : ''}(${argList(loc.t.ps.map((t, i) => ({ name: 'p' + i, t, ref: false })), as, n, nm)}))`, t: loc.t.ret }
      for (let c = cls; c; c = c.base ? pr.classes.get(c.base) ?? null : null) { const ms = c.methods.filter(m => m.name === nm); if (ms.length) { const m = pick(ms, as); return { js: `(yield* this.m_${m.name}_${mek(m, c)}(${argList(m.ps, as, n, nm)}))`, t: m.ret } } }
      const fs = pr.funcs.filter(f => f.name === nm); if (fs.length) { const f = pick(fs, as); if (!f.body) fail(`${nm}() bildirilmiş ama gövdesi yazılmamış.`, n); return { js: `(yield* ${fname(f)}(${argList(f.ps, as, n, nm)}))`, t: f.ret } }
      if (['min', 'max'].includes(nm) && as.length === 2) { const a = ex(as[0]), b = ex(as[1]), t = common(a.t, b.t); return { js: `Math.${nm}(${num(a, n)},${num(b, n)})`, t } }
      if (nm === 'abs' && as.length === 1) { const a = ex(as[0]); return { js: `Math.abs(${num(a, n)})`, t: prom(a.t) } }
      if (nm === 'sq' && as.length === 1) { const a = ex(as[0]); return arith('*', a, a, n) }
      if (nm === 'constrain' && as.length === 3) { const v = as.map(ex); const t = v.map(x => x.t).reduce(common); return { js: `Math.min(Math.max(${num(v[0], n)},${num(v[1], n)}),${num(v[2], n)})`, t } }
      if (nm === 'F' || nm === 'PSTR' || nm === 'makeKeymap') { const x = ex(as[0]); return { ...x, js: nm === 'makeKeymap' ? x.js : x.js } }
      if (nm === 'pgm_read_byte' || nm === 'pgm_read_word' || nm === 'pgm_read_dword' || nm === 'pgm_read_float' || nm === 'pgm_read_byte_near' || nm === 'pgm_read_ptr') { const x = ex(as[0]); if (x.t.k !== 'ptr') fail(`${nm}() adres ister: ${nm}(&dizi[i])`, n); return { js: x.js + '.v', t: (x.t as any).to } }
      if (nm === 'bitSet' || nm === 'bitClear' || nm === 'bitWrite' || nm === 'bitToggle') { const x = ex(as[0]), b = num(ex(as[1]), n); lval(x, n); const v = nm === 'bitWrite' ? num(ex(as[2]), n) : ''; return { js: `(${x.js}=${wrap(nm === 'bitSet' ? `(${x.js}|(1<<${b}))` : nm === 'bitClear' ? `(${x.js}&~(1<<${b}))` : nm === 'bitToggle' ? `(${x.js}^(1<<${b}))` : `R.bw(${x.js},${b},${v})`, x.t, true)})`, t: VOID } }
      if (nm === 'sprintf' || nm === 'snprintf') { const k = nm === 'sprintf' ? 1 : 2; if (as.length < k + 1) fail(`${nm}() eksik parametre.`, n); const b = ex(as[0]); return { js: `R.spf(${b.t.k === 'arr' ? `new R.P(${b.js},0)` : b.js},${k === 2 ? num(ex(as[1]), n) : 'Infinity'},${fmtArgs(as.slice(k), n)})`, t: INT } }
      if (nm === 'deserializeJson') { if (as.length < 2) fail('deserializeJson(doc, metin) biçiminde yaz.', n); const d = ex(as[0]), s = ex(as[1]); if (!isJ(d.t)) fail('İlk parametre JsonDocument olmalı.', n); return { js: `R.jparse(${d.js},${s.t.k === 'lib' ? `(yield* ${s.js}.readString())` : cv(s, STR, n)})`, t: { k: 'lib', name: 'DeserializationError' } } }
      if (nm === 'serializeJson' || nm === 'serializeJsonPretty') { if (as.length < 2) fail('serializeJson(doc, hedef) biçiminde yaz.', n); const d = ex(as[0]), o = ex(as[1]), J = `R.jser(${d.js},${nm.length > 13})`; if (o.t.k === 'str') { lval(o, n); return { js: `(${o.js}=${J}).length`, t: INT } } if (o.t.k === 'lib' && PRINTERS.has(o.t.name)) return { js: `(yield* ${o.js}.puts(${J}))`, t: INT }; if (isCharP(o.t)) return { js: `R.spf(${cv(o, { k: 'ptr', to: CH }, n)},Infinity,'%s',${J})`, t: INT }; fail('serializeJson hedefi String, char dizisi ya da Serial olmalı.', n) }
      if (nm === 'measureJson') return { js: `R.jser(${ex(as[0]).js},false).length`, t: INT }
      const B = BUILTINS[nm]
      if (B) {
        const a = bargs(B[1], as, n, nm)
        if (PINFN.has(nm)) { const c = ex(as[0]).c, m = as[1] && ex(as[1]).c; if (c !== undefined) uses.push({ fn: nm, pin: c, arg: m, line: n }) }
        if (nm === 'attachInterrupt' && as[0].e !== 'call') { const c = ex(as[0]).c; if (c !== undefined && bd.fam === 'avr' && c >= 2) add('uyari', 'KESME_PIN', n, `attachInterrupt(${c}, …) kesme numarası bekler, pin numarası değil.`, `attachInterrupt(digitalPinToInterrupt(${c}), …) yaz.`); }
        const g = B[2] ? `(yield* R.b.${nm}(${a}))` : `R.b.${nm}(${a})`; return { js: g, t: B[0] === 'I' ? INT : RT[B[0]] }
      }
      if (nm === 'delay' || nm === 'main') fail(`${nm} kullanımı hatalı.`, n)
      const g = suggest(nm, [...Object.keys(BUILTINS), ...pr.funcs.map(f => f.name), 'min', 'max', 'abs', 'constrain', 'sprintf']); return fail(`${nm}() adında bir işlev yok.`, n, g ? `Bunu mu demek istedin: ${g}` : 'İşlevi tanımla ya da gerekli kütüphaneyi ekle.')
    }
    const f = ex(e.f); if (f.t.k === 'fn') return { js: `(yield* ${f.js}(${argList(f.t.ps.map((t, i) => ({ name: 'p' + i, t, ref: false })), as, n, 'işlev')}))`, t: f.t.ret }
    return fail('Bu ifade işlev gibi çağrılamaz.', n)
  }
  const fmtArgs = (as: Ex[], n: number) => as.map((a, i) => { const x = ex(a); return i === 0 || isCharP(x.t) ? cv(x, STR, n) : x.t.k === 'str' ? fail('printf içinde String kullanılamaz.', n, 'metin.c_str() yaz.') : num(x, n) }).join(',')
  function mcall(e: Ex): V {
    const n = e.n, m: string = e.f.m, as: Ex[] = e.args; let o = ex(e.f.o)
    if (e.f.arrow) { if (o.t.k !== 'ptr') fail('-> yalnızca işaretçilerde kullanılır.', n, 'Nokta (.) kullan.'); o = { js: e.f.o.e === 'this' ? 'this' : o.js + '.v', t: (o.t as any).to, lv: true } } else if (o.t.k === 'ptr' && isObj(o.t.to)) fail(`İşaretçide nokta yerine -> kullanılır.`, n)
    if (o.t.k === 'str') { const M = STRM[m]; if (!M) return fail(`String.${m}() yok.`, n, suggest(m, Object.keys(STRM)) || undefined); const a = bargs(M[2], as, n, m); if (M[3]) { lval(o, n); return { js: `(${o.js}=${M[1](o.js, a)})`, t: VOID } } return { js: M[1](o.js, a), t: M[0] } }
    if (o.t.k === 'obj') { for (let c = pr.classes.get(o.t.name); c; c = c.base ? pr.classes.get(c.base) : undefined) { const ms = c.methods.filter(x => x.name === m); if (ms.length) { const f = pick(ms, as); return { js: `(yield* ${o.js}.m_${m}_${mek(f, c)}(${argList(f.ps, as, n, m)}))`, t: f.ret } } const fd = c.fields.find(f => f.name === m && f.t.k === 'fn'); if (fd && fd.t.k === 'fn') return { js: `(yield* ${o.js}.f_${m}(${argList(fd.t.ps.map((t, i) => ({ name: 'p' + i, t, ref: false })), as, n, m)}))`, t: fd.t.ret } } return fail(`${o.t.name} içinde ${m}() yok.`, n) }
    if (o.t.k === 'lib') {
      const L = LIBS[o.t.name]
      if (PRINTERS.has(o.t.name) && ['print', 'println', 'printf', 'write'].includes(m)) {
        if (m === 'printf') return { js: `(yield* ${o.js}.puts(R.fmt(${fmtArgs(as, n)})))`, t: INT }
        if (m !== 'write') { if (as.length > 2 || (m === 'print' && !as.length)) fail(`${m}() en fazla 2 parametre alır.`, n, 'Birden çok değeri ayrı print satırlarıyla yaz.'); let s = "''"; if (as.length) { const x = ex(as[0]), b = as[1] ? num(ex(as[1]), n) : ''; s = x.t.k === 'lib' ? `String(${x.js})` : x.t.k === 'obj' || (x.t.k === 'arr' && !isCharP(x.t)) ? fail(`${tname(x.t)} doğrudan yazdırılamaz.`, n, 'Elemanları tek tek yazdır.') : isF(x.t) ? `R.pf(${x.js},${b || 2})` : x.t.k === 'int' && !x.t.ch && b ? `R.pb(${x.js},${b},${x.t.b})` : cv(x, STR, n) } return { js: `(yield* ${o.js}.puts(${s}${m === 'println' ? "+'\\r\\n'" : ''}))`, t: INT } }
        const x = ex(as[0]); if (as.length === 2) return { js: `(yield* ${o.js}.puts(R.bs(${bargs('pn', as, n, m)})))`, t: INT }; return { js: `(yield* ${o.js}.puts(${isNum(x.t) ? `String.fromCharCode(${num(x, n)}&255)` : cv(x, STR, n)}))`, t: INT }
      }
      const M = L?.m[m]; if (!M) return fail(`${o.t.name}.${m}() simülasyonda yok.`, n, (() => { const g = suggest(m, Object.keys(L?.m ?? {})); return g ? `Bunu mu demek istedin: ${g}` : 'Desteklenenler: ' + Object.keys(L?.m ?? {}).join(', ') })())
      const a = bargs(M[1], as, n, `${o.t.name}.${m}`); return { js: M[2] ? `(yield* ${o.js}.${m}(${a}))` : `${o.js}.${m}(${a})`, t: M[0] === 'I' ? INT : RT[M[0]] }
    }
    return fail(`${tname(o.t)} türünde .${m}() çağrılamaz.`, n)
  }
  function ctor(t: T, as: Ex[], n: number): V {
    if (t.k === 'obj') { const c = pr.classes.get(t.name)!, cs = c.methods.filter(m => m.name === ''); if (cs.length) { const f = pick(cs, as); return { js: `(yield* new C_${t.name}().$ctor${mek(f, c)}(${argList(f.ps, as, n, t.name)}))`, t } } if (!as.length) return { js: `new C_${t.name}()`, t }; return { js: init(t, { e: 'list', n, it: as }, n), t } }
    if (t.k === 'lib') { usedLibs.add(t.name); const L = LIBS[t.name]; if (L.ctor === null) return fail(`${t.name} nesnesi oluşturulamaz, doğrudan kullanılır.`, n); return { js: `R.mk(${JSON.stringify(t.name)},[${bargs(L.ctor, as, n, t.name)}])`, t } }
    if (t.k === 'str') { if (!as.length) return { js: "''", t }; const x = ex(as[0]); if (as[1]) { const b = num(ex(as[1]), n); return { js: isF(x.t) ? `R.pf(${x.js},${b})` : `R.pb(${num(x, n)},${b},32)`, t } } return { js: cv(x, STR, n), t } }
    if (!as.length) return { js: zero(t, n), t }; const x = ex(as[0]); return { js: cv(x, t, n), t, c: x.c !== undefined && t.k !== 'bool' ? (t.k === 'int' ? wrapC(x.c, t) : x.c) : undefined }
  }
  function zero(t: T, n: number): string { switch (t.k) { case 'int': case 'flt': case 'dbl': return '0'; case 'bool': return 'false'; case 'str': return "''"; case 'ptr': case 'fn': return 'null'; case 'obj': case 'lib': return ctor(t, [], n).js; case 'arr': { fix(t, n); return TA(t.of) ? `new ${TA(t.of)}(${t.len})` : `[${Array.from({ length: t.len! }, () => zero(t.of, n)).join(',')}]` } } return '0' }
  function fix(t: T, n: number) { if (t.k !== 'arr') return; if (t.len === undefined) { if (!t.n) fail('Dizi boyutu belirtilmemiş.', n, 'Örnek: int dizi[10];'); const c = ex(t.n!).c; if (c === undefined) fail('Dizi boyutu sabit bir sayı olmalı.', n, 'const int BOYUT = 10; gibi bir sabit kullan.'); if (c! > 100000) fail('Dizi çok büyük.', n); if (c! < 1) fail('Dizi boyutu en az 1 olmalı.', n); t.len = c } fix(t.of, n) }
  function init(t: T, x: Ex, n: number): string {
    if (t.k === 'arr') {
      if (x.e === 'str') { if (t.n) fix(t, n); else t.len = x.v.length + 1; if (x.v.length + 1 > t.len!) add('hata', 'DIZI_SINIRI', n, `"${x.v}" metni ${t.len} karakterlik diziye sığmıyor.`, `En az ${x.v.length + 1} yap (sondaki 0 karakteri dahil).`); return `R.ca(${JSON.stringify(x.v)},${t.len})` }
      if (x.e !== 'list') return fail('Dizi { } ile başlatılmalı.', n)
      if (t.n || t.len !== undefined) fix(t, n); else { t.len = x.it.length; if (t.of.k === 'arr') fix(t.of, n) }
      if (x.it.length > t.len!) add('hata', 'DIZI_SINIRI', n, `Dizi ${t.len} elemanlı ama ${x.it.length} değer verilmiş.`)
      const it = x.it.slice(0, t.len).map((q: Ex) => init(t.of, q, n)); if (TA(t.of)) return `R.ta(${TA(t.of)},${t.len},[${it}])`; for (let i = it.length; i < t.len!; i++) it.push(zero(t.of, n)); return `[${it}]`
    }
    if (x.e === 'list') { if (t.k === 'obj') { const c = pr.classes.get(t.name)!; if (c.methods.some(m => m.name === '')) return ctor(t, x.it, n).js; if (x.it.length > c.fields.length) fail(`${t.name} ${c.fields.length} üyeli, ${x.it.length} değer verilmiş.`, n); return `Object.assign(new C_${t.name}(),{${x.it.map((q: Ex, i: number) => `f_${c.fields[i].name}:${init(c.fields[i].t, q, n)}`)}})` } if (t.k === 'lib') return ctor(t, x.it, n).js; if (!x.it.length) return zero(t, n); if (x.it.length === 1) return init(t, x.it[0], n); return fail(`${tname(t)} için liste kullanılamaz.`, n) }
    return cv(ex(x), t, n)
  }

  // ---- deyimler
  const tick = (n: number, c = 1) => `R.t+=${(Math.max(1, c) * (bd.fam === 'avr' ? 0.125 : 0.03)).toFixed(2)};R.line=${n};if(R.t>=R.lim)yield* R.brk();`
  const push = () => scopes.push(new Map()), pop = () => scopes.pop()
  const plist = (ps: Param[]) => ps.map(p => 'l_' + p.name).join(',')
  function body(f: Func): string { const pf = fn; fn = f; push(); for (const p of f.ps) scopes.at(-1)!.set(p.name, { js: 'l_' + p.name, t: p.t, isRef: p.ref && !isObj(p.t) }); const s = f.body ? f.body.b.map(st).join('\n') : ''; pop(); fn = pf; return s }
  function varSt(v: Var): string {
    if (scopes.at(-1)!.has(v.name)) fail(`"${v.name}" bu blokta zaten tanımlı.`, v.n)
    if (v.t.k === 'void') fail('void türünde değişken olmaz.', v.n)
    let js = 'l_' + v.name, t = v.t, r: string, isRef = false
    if (t.k === 'auto') { const x = ex(v.init ?? fail('auto için başlangıç değeri gerekli.', v.n)); t = x.t.k === 'arr' ? { k: 'ptr', to: x.t.of } : x.t; r = v.ref && isObj(t) ? x.js : cv(x, t, v.n) }
    else if (v.ref) { const x = ex(v.init ?? fail('Referans başlatılmalı.', v.n)); if (isObj(t)) r = x.js; else { r = addr(x, v.init!, v.n); isRef = true } }
    else r = v.args ? ctor(t, v.args, v.n).js : v.init ? init(t, v.init, v.n) : zero(t, v.n)
    let c: number | undefined; if (v.isConst && v.init && isNum(t)) { c = ex(v.init).c; if (c !== undefined && t.k === 'int') c = wrapC(c, t); if (t.k === 'bool') c = undefined }
    if (v.isStatic) { js = `s_${uid++}_${v.name}`; hoist.push(`let ${js},${js}_i=false;`); scopes.at(-1)!.set(v.name, { js, t, c }); globals.push({ name: `${fn?.name ?? ''}.${v.name}`, t: tname(t) }); hoist.push(`W_[${JSON.stringify(`${fn?.name ?? ''}.${v.name}`)}]=()=>${js};`); return `if(!${js}_i){${js}_i=true;${js}=${r};}` }
    scopes.at(-1)!.set(v.name, { js, t, c, isRef }); return `let ${js}=${r};`
  }
  const condJs = (e: Ex, n: number): [string, string] => { if (e.e === 'decl') { const s = varSt(e.v); return [s, cv(ident({ e: 'id', n, v: e.v.name }), BOOL, n)] } if (e.e === 'asg' && e.op === '=' && e.r.e !== 'call') add('uyari', 'ATAMA_KOSUL', n, 'Koşulda = atama yapar, karşılaştırmaz.', 'Karşılaştırma için == yaz.'); return ['', cv(ex(e), BOOL, n)] }
  function st(s: St): string { try { return st0(s) } catch (e: any) { if (e instanceof CodeError) { add('hata', 'KOD', e.line, e.message, e.coz); if (s.s === 'var') for (const v of s.vs) if (!scopes.at(-1)!.has(v.name)) scopes.at(-1)!.set(v.name, { js: '0', t: v.t.k === 'auto' ? INT : v.t }); return '' } throw e } }
  function st0(s: St): string {
    nodes = 0; const n = s.n
    switch (s.s) {
      case 'block': { push(); const r = s.b.map(st).join('\n'); pop(); return `{${r}}` }
      case 'empty': return ';'
      case 'var': { const r = s.vs.map(varSt).join(''); return tick(n, nodes) + r }
      case 'ex': { const x = ex(s.x); if (s.x.e === 'bin' && s.x.op === '==') add('uyari', 'ETKISIZ', n, 'Bu satır karşılaştırma yapıyor ama sonucu kullanmıyor.', 'Atama için tek = kullan.'); else if (s.x.e === 'id' && x.t.k === 'fn') add('uyari', 'ETKISIZ', n, `${s.x.v} çağrılmıyor, parantez eksik.`, `${s.x.v}(); yaz.`); return tick(n, nodes) + x.js + ';' }
      case 'if': { push(); const [d, c] = condJs(s.c, n), k = nodes; if (s.a.s === 'empty') add('uyari', 'BOS_IF', n, 'if satırının sonundaki ; koşulu etkisiz bırakıyor.', 'if (...) sonrasındaki ; işaretini sil.'); const r = `{${tick(n, k)}${d}if(${c}){${st(s.a)}}${s.b ? `else{${st(s.b)}}` : ''}}`; pop(); return r }
      case 'while': { push(); const [d, c] = condJs(s.c, n), k = nodes; const r = d ? `for(;;){${tick(n, k)}${d}if(!${c})break;${st(s.b)}}` : `while(${c}){${tick(n, k)}${st(s.b)}}`; pop(); return r }
      case 'do': { const b = st(s.b); return `do{${tick(n)}${b}}while(${cv(ex(s.c), BOOL, n)});` }
      case 'for': { push(); const i = s.i ? st(s.i) : ''; nodes = 0; const c = s.c ? cv(ex(s.c), BOOL, n) : 'true', u = s.u ? ex(s.u).js : '', k = nodes; if (s.b.s === 'empty' && s.c && !/yield/.test(c + u)) add('uyari', 'BOS_FOR', n, 'for satırının sonundaki ; döngüyü boş bırakıyor.', 'Fazladan ; işaretini sil.'); const r = `{${i}for(;${c};${u}){${tick(n, k)}${st(s.b)}}}`; pop(); return r }
      case 'each': { push(); const x = ex(s.x), a: T = x.t.k === 'arr' ? x.t.of : x.t.k === 'str' ? CH : isJ(x.t) ? { k: 'lib', name: 'JsonVariant' } : fail('Bu ifade üzerinde dolaşılamaz.', n), t = s.t.k === 'auto' ? a : s.t; scopes.at(-1)!.set(s.name, { js: 'l_' + s.name + (s.ref && !isObj(t) ? '.v' : ''), t }); const r = s.ref && !isObj(t) ? `for(let _i=0,_a=${x.js};_i<_a.length;_i++){const l_${s.name}=new R.P(_a,_i);${tick(n)}${st(s.b)}}` : `for(let l_${s.name} of ${x.t.k === 'str' ? `R.sb(${x.js})` : isJ(x.t) ? `${x.js}.$list()` : x.js}){${tick(n)}${st(s.b)}}`; pop(); return r }
      case 'switch': { const x = ex(s.x), v = num(x, n); push(); const r = `${tick(n)}switch(${v}){${s.cs.map((c: any) => { if (c.v) { const q = ex(c.v); if (q.c === undefined) fail('case değeri sabit olmalı.', c.n); return `case ${q.c}:${c.b.map(st).join('\n')}` } return `default:${c.b.map(st).join('\n')}` }).join('\n')}}`; pop(); return r }
      case 'break': return 'break;'; case 'continue': return 'continue;'
      case 'return': { const f = fn!; if (!s.x) { if (f.ret.k !== 'void') fail(`${f.name}() bir değer döndürmeli.`, n); return f.name === '' && f.cls ? 'return this;' : 'return;' } if (s.x.e === 'list') return `return ${init(f.ret, s.x, n)};`; const x = ex(s.x); if (f.ret.k === 'void') { if (x.t.k === 'void') return `${x.js};return;`; if (f.name) fail(`${f.name}() void türünde, değer döndüremez.`, n); return `return ${x.js};` } const r = f.retRef && isObj(f.ret) ? x.js : cv(x, f.ret, n); return `${tick(n, nodes)}return ${r};` }
    }
    return fail('Desteklenmeyen deyim.', n)
  }
  // ---- sınıflar, genel değişkenler, işlevler
  const out: string[] = [], initJs: string[] = []
  const guard = (g: () => void) => { try { g() } catch (e: any) { if (e instanceof CodeError) add('hata', 'KOD', e.line, e.message, e.coz); else throw e } }
  if (!bd.kablosuz) for (const q of pr.includes) if (/^(WiFi|ESP8266WiFi|HTTPClient|WebServer|ESP8266WebServer|ESP8266HTTPClient)/.test(q.name)) { add('hata', 'WIFI_YOK', q.line, 'Bu kartta Wi-Fi yok.', 'ESP32, ESP8266, Deneyap Kart, Pico W ya da Uno R4 WiFi kullan.'); break }
  for (const q of pr.includes) { const spp = q.name === 'BluetoothSerial.h', ble = /^(BLE\w+|NimBLEDevice)\.h$/.test(q.name); if (!spp && !ble || bd.fam === 'esp32' || ble && /^esp32(s3|c3)$/.test(bd.fam)) continue; add('hata', 'BT_YOK', q.line, spp ? 'Bu kartta klasik Bluetooth yok.' : 'Bu kartta BLE yok.', spp && /^esp32(s3|c3)$/.test(bd.fam) ? 'Bu kart yalnız BLE destekler: BLEDevice.h kullan ya da hc-05 modülü ekle.' : 'ESP32 ya da Deneyap Kart kullan ya da devreye hc-05 modülü ekle.'); break }
  // önce genel değişkenlerin türleri ve sabitleri
  for (const o of pr.order) guard(() => {
    if ('c' in o) { const c = pr.classes.get(o.c)!; for (const f of c.fields) if (f.t.k === 'arr') { if (f.t.n) fix(f.t, f.n) } return }
    const v = o.v; if (G.has(v.name) && !G.get(v.name)!.konst && !G.get(v.name)!.js.startsWith('R.o.')) fail(`"${v.name}" iki kez tanımlanmış.`, v.n)
    push(); let js = 'g_' + v.name, t = v.t, r: string
    if (t.k === 'auto') { const x = ex(v.init!); t = x.t; r = x.js } else r = v.args ? ctor(t, v.args, v.n).js : v.init ? init(t, v.init, v.n) : zero(t, v.n)
    let c: number | undefined; if (v.init && isNum(t) && t.k !== 'bool' && (v.isConst || !assigned.has(v.name))) { c = ex(v.init).c; if (c !== undefined && t.k === 'int') c = wrapC(c, t) } else if (!v.init && !v.args) void 0
    pop(); out.push(`let ${js};`); initJs.push(`R.line=${v.n};${js}=${r};`)
    // const olmayan ama hiç değişmeyen değişken de pin numarası gibi sabit sayılır
    G.set(v.name, { js, t, c, konst: v.isConst }); if (!v.isConst && !isObj(t)) { globals.push({ name: v.name, t: tname(t) }); out.push(`W_[${JSON.stringify(v.name)}]=()=>${js};`) }
  })
  for (const c of pr.classes.values()) guard(() => {
    cls = c; const inst = c.fields.filter(f => !f.isStatic); scopes.push(new Map())
    const val = (f: Var) => f.args ? ctor(f.t, f.args, f.n).js : f.init ? init(f.t, f.init, f.n) : zero(f.t, f.n)
    let s = `class C_${c.name}${c.base ? ' extends C_' + c.base : ''}{constructor(){${c.base ? 'super();' : ''}${inst.map(f => `this.f_${f.name}=${val(f)};`).join('')}}\n$copy(){return new C_${c.name}().$set(this)}\n$set(o){${c.base ? 'super.$set(o);' : ''}${inst.map(f => `this.f_${f.name}=R.cp(o.f_${f.name});`).join('')}return this}\n`
    for (const m of c.methods) guard(() => { if (!m.body && m.name) return; push(); for (const p of m.ps) scopes.at(-1)!.set(p.name, { js: 'l_' + p.name, t: p.t, isRef: p.ref && !isObj(p.t) }); let pre = ''; for (const q of m.inits ?? []) { if (q.name === c.base) { const b = pr.classes.get(c.base)!, fs = b.methods.filter(x => x.name === '' && x.ps.length >= q.args.length), f = fs.length ? pick(fs, q.args) : undefined; if (f) pre += `yield* super.$ctor${mek(f, b)}(${argList(f.ps, q.args, m.n, c.base)});`; continue } const f = c.fields.find(f => f.name === q.name); if (!f) fail(`${c.name} içinde "${q.name}" üyesi yok.`, m.n); pre += `this.f_${q.name}=${ctor(f!.t, q.args, m.n).js};` } pop(); s += `*${m.name ? `m_${m.name}_${mek(m, c)}` : `$ctor${mek(m, c)}`}(${plist(m.ps)}){${pre}${body(m)}${m.name ? '' : 'return this;'}}\n` })
    scopes.pop(); out.push(s + '}'); for (const f of c.fields.filter(f => f.isStatic)) initJs.unshift(`C_${c.name}.f_${f.name}=${val(f)};`); cls = null
  })
  cls = null
  for (const f of pr.funcs) if (f.body) guard(() => { out.push(`function* ${fname(f)}(${plist(f.ps)}){${body(f)}${f.ret.k === 'void' ? '' : `return ${f.ret.k === 'obj' || f.ret.k === 'lib' ? 'null' : zero(f.ret, f.n)};`}}`); if (f.ret.k !== 'void' && !hasRet(f.body!)) add('uyari', 'RETURN_YOK', f.n, `${f.name}() ${tname(f.ret)} döndürmeli ama return satırı yok.`) })
  const need = (n: string) => pr.funcs.find(f => f.name === n && f.body && !f.ps.length)
  if (!need('setup')) add('hata', 'SETUP_YOK', 1, 'void setup() işlevi yok.', 'Her Arduino programında setup() ve loop() bulunmalı.')
  if (!need('loop')) add('hata', 'LOOP_YOK', 1, 'void loop() işlevi yok.', 'Boş bile olsa ekle: void loop() { }')
  const ok = !diags.some(d => d.sev === 'hata' && d.kod !== 'DIZI_SINIRI')
  return { js: `"use strict";const W_={};${hoist.join('')}\n${out.join('\n')}\nreturn {watch:W_,init:function*(){${initJs.join('\n')}},setup:${ok ? 'F_setup_0' : 'null'},loop:${ok ? 'F_loop_0' : 'null'}}`, diags, uses, globals, ok, libs: usedLibs }
}
function hasRet(s: any): boolean { if (!s || typeof s !== 'object') return false; if (Array.isArray(s)) return s.some(hasRet); if (s.s === 'return') return true; if (s.e) return false; return Object.keys(s).some(k => typeof s[k] === 'object' && hasRet(s[k])) || (s.s === 'while' && s.c?.v === true) }
