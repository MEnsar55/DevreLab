// Özel parçalardaki "cikis: OUT = VCC*nem/100" ifadeleri için güvenli (eval'siz) değerlendirici.
type Fn = (env: Record<string, number>) => number
const FN: Record<string, (...a: number[]) => number> = { min: Math.min, max: Math.max, abs: Math.abs, sin: Math.sin, cos: Math.cos, sqrt: Math.sqrt, exp: Math.exp, log: Math.log, pow: Math.pow, round: Math.round, floor: Math.floor, taban: Math.floor, bit: (x, n) => Math.floor(x / 2 ** n) % 2, ve: (...a) => +a.every(Boolean), veya: (...a) => +a.some(Boolean), degil: x => +!x, eger: (c, a, b) => (c ? a : b), if: (c, a, b) => (c ? a : b), clamp: (x, a, b) => Math.min(b, Math.max(a, x)), sinirla: (x, a, b) => Math.min(b, Math.max(a, x)) }
export function compileExpr(src: string): Fn {
  const tk = src.match(/0x[\da-fA-F]+|\d+\.?\d*|\.\d+|[A-Za-z_çğıöşüÇĞİÖŞÜ][\wçğıöşüÇĞİÖŞÜ]*|<=|>=|==|!=|[-+*/%()<>,]|\S/g) || []; let i = 0
  const eat = (s: string) => tk[i] === s ? (i++, true) : false
  const prim = (): Fn => {
    const t = tk[i++]; if (t === undefined) throw Error('ifade eksik')
    if (t === '(') { const e = cmp(); if (!eat(')')) throw Error(') bekleniyordu'); return e }
    if (t === '-') { const e = prim(); return v => -e(v) }
    if (/^[\d.]/.test(t)) { const n = Number(t); return () => n }
    if (/^[A-Za-z_çğıöşüÇĞİÖŞÜ]/.test(t)) {
      if (eat('(')) { const f = Object.hasOwn(FN, t) ? FN[t] : null; if (!f) throw Error(`bilinmeyen işlev: ${t}`); const a: Fn[] = []; if (!eat(')')) { do a.push(cmp()); while (eat(',')); if (!eat(')')) throw Error(') bekleniyordu') } return v => f(...a.map(x => x(v))) }
      return v => v[t] ?? 0
    }
    throw Error(`beklenmeyen "${t}"`)
  }
  const bin = (next: () => Fn, ops: Record<string, (a: number, b: number) => number>) => (): Fn => { let l = next(); while (tk[i] && Object.hasOwn(ops, tk[i])) { const o = ops[tk[i++]], a = l, b = next(); l = v => o(a(v), b(v)) } return l }
  const mul = bin(prim, { '*': (a, b) => a * b, '/': (a, b) => b ? a / b : 0, '%': (a, b) => b ? a % b : 0 })
  const add = bin(mul, { '+': (a, b) => a + b, '-': (a, b) => a - b })
  const cmp: () => Fn = bin(add, { '<': (a, b) => +(a < b), '>': (a, b) => +(a > b), '<=': (a, b) => +(a <= b), '>=': (a, b) => +(a >= b), '==': (a, b) => +(a === b), '!=': (a, b) => +(a !== b) })
  const e = cmp(); if (i < tk.length) throw Error(`fazladan "${tk[i]}"`); return e
}
