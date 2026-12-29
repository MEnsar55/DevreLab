import { kaynak } from './kutuphane'
export interface Tok { t: 'id' | 'num' | 'str' | 'chr' | 'op' | 'eof'; v: string; n: number; sp?: boolean }
export class CodeError extends Error { constructor(msg: string, public line: number, public coz?: string) { super(msg) } }
const OPS = ['<<=', '>>=', '...', '->', '++', '--', '<<', '>>', '<=', '>=', '==', '!=', '&&', '||', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '::', '##']
const ESC: Record<string, string> = { n: '\n', t: '\t', r: '\r', '0': '\0', '\\': '\\', "'": "'", '"': '"', a: '\x07', b: '\b', f: '\f', v: '\v', '?': '?' }
const utf8 = (s: string) => { const b = new TextEncoder().encode(s); let o = ''; for (const x of b) o += String.fromCharCode(x); return o }
export function lex(s: string, line = 1): Tok[] {
  const o: Tok[] = []; let i = 0, sp = false; const L = s.length
  const push = (t: Tok['t'], v: string) => { o.push({ t, v, n: line, sp }); sp = false }
  while (i < L) {
    const c = s[i]
    if (c === '\n') { line++; i++; sp = true; continue }
    if (c === ' ' || c === '\t' || c === '\r' || c === '\u00a0') { i++; sp = true; continue }
    if (/[A-Za-z_$\u0080-\uffff]/.test(c)) { let j = i + 1; while (j < L && /[\w$\u0080-\uffff]/.test(s[j])) j++; const w = s.slice(i, j); if (/[^\x00-\x7f]/.test(w)) throw new CodeError(`"${w}" adında Türkçe veya özel karakter var.`, line, 'Değişken ve işlev adlarında yalnızca İngilizce harf kullan.'); i = j; push('id', w); continue }
    if (/\d/.test(c) || (c === '.' && /\d/.test(s[i + 1] || ''))) { const m = s.slice(i).match(/^(0[xX][\da-fA-F']+|0[bB][01']+|(?:\d[\d']*\.?[\d']*|\.\d+)(?:[eE][+-]?\d+)?)([uUlLfF]*)/)!; i += m[0].length; push('num', m[0].replace(/'/g, '')); continue }
    if (c === '"' || c === "'") {
      let j = i + 1, v = ''
      while (j < L && s[j] !== c) { if (s[j] === '\n') throw new CodeError(c === '"' ? 'Metin kapanmamış, çift tırnak eksik.' : 'Karakter kapanmamış, tek tırnak eksik.', line); if (s[j] === '\\') { j++; if (s[j] === 'x') { const m = s.slice(j + 1).match(/^[\da-fA-F]{1,2}/); v += String.fromCharCode(parseInt(m?.[0] || '0', 16)); j += 1 + (m?.[0].length || 0) } else if (/[0-7]/.test(s[j])) { const m = s.slice(j).match(/^[0-7]{1,3}/)!; v += String.fromCharCode(parseInt(m[0], 8)); j += m[0].length } else { v += ESC[s[j]] ?? s[j]; j++ } } else { const cp = String.fromCodePoint(s.codePointAt(j)!); v += utf8(cp); j += cp.length } }
      if (j >= L) throw new CodeError('Metin kapanmamış, tırnak eksik.', line)
      i = j + 1; push(c === '"' ? 'str' : 'chr', v); continue
    }
    const op = OPS.find(x => s.startsWith(x, i)) ?? c
    if (!/[-+*/%=<>!&|^~?:;,.(){}\[\]#]/.test(c)) throw new CodeError(`Beklenmeyen karakter: ${c}`, line, /[“”‘’]/.test(c) ? 'Kopyalarken tırnaklar bozulmuş; düz tırnak kullan.' : undefined)
    i += op.length; push('op', op)
  }
  return o
}
/** Yorumları siler (satır sayısı korunur), #define/#if/#include işler, makroları açar. */
export function preprocess(src: string, defs0: Record<string, string>, alinan = new Set<string>()): { toks: Tok[]; includes: { name: string; line: number }[]; mac: Map<string, { args?: string[]; body: Tok[] }> } {
  src = src.replace(/\r\n?/g, '\n').replace(/\bstd::string\b/g, 'String').replace(/\bR"([^()\\\s]{0,16})\(([\s\S]*?)\)\1"/g, (_, _d, t: string) => '"' + t.replace(/[\\"]/g, '\\$&').replace(/\n/g, '\\n') + '"' + '\n'.repeat(t.split('\n').length - 1))
  let s = '', i = 0; let ln = 1
  while (i < src.length) {
    const c = src[i]
    if (c === '\n') ln++
    if (c === '"' || c === "'") { let j = i + 1; while (j < src.length && src[j] !== c && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1; s += src.slice(i, j + 1); if (src[j] === '\n') ln++; i = j + 1 }
    else if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++ }
    else if (c === '/' && src[i + 1] === '*') { const j = src.indexOf('*/', i + 2); if (j < 0) throw new CodeError('/* yorumu kapanmamış.', ln, 'Sonuna */ ekle.'); const t = src.slice(i, j + 2).replace(/[^\n]/g, ''); ln += t.length; s += ' ' + t; i = j + 2 }
    else { s += c; i++ }
  }
  type Mac = { args?: string[]; body: Tok[] }
  const mac = new Map<string, Mac>(); for (const [k, v] of Object.entries(defs0)) mac.set(k, { body: lex(v) })
  const exp: Tok[] = [], includes: { name: string; line: number }[] = [], out: Tok[] = [], stack: { on: boolean; done: boolean; par: boolean }[] = []
  const on = () => stack.every(x => x.on)
  const expand = (ts: Tok[], hide: Set<string>): Tok[] => {
    const o: Tok[] = []
    for (let i = 0; i < ts.length; i++) {
      const t = ts[i], m = t.t === 'id' && !hide.has(t.v) ? mac.get(t.v) : undefined
      if (!m) { o.push(t); continue }
      const h2 = new Set(hide).add(t.v)
      if (!m.args) { o.push(...expand(m.body.map(b => ({ ...b, n: t.n })), h2)); continue }
      if (ts[i + 1]?.v !== '(' || ts[i + 1].t !== 'op') { o.push(t); continue }
      const args: Tok[][] = [[]]; let d = 1, j = i + 2
      for (; j < ts.length; j++) { const q = ts[j]; if (q.t === 'op') { if (q.v === '(' || q.v === '{' || q.v === '[') d++; else if (q.v === ')' || q.v === '}' || q.v === ']') { if (!--d) break } else if (q.v === ',' && d === 1) { args.push([]); continue } } args.at(-1)!.push(q) }
      const b: Tok[] = []; m.body.forEach((q, k) => { const ix = q.t === 'id' ? m.args!.indexOf(q.v) : -1; if (q.v === '#' && q.t === 'op') return; if (ix < 0) b.push({ ...q, n: t.n }); else if (m.body[k - 1]?.v === '#') b.push({ t: 'str', v: (args[ix] || []).map(x => x.v).join(' '), n: t.n }); else b.push(...expand(args[ix] || [], hide)) })
      for (let k = 1; k < b.length - 1; k++) if (b[k].v === '##' && b[k].t === 'op') { b.splice(k - 1, 3, { ...b[k - 1], v: b[k - 1].v + b[k + 1].v }); k-- }
      o.push(...expand(b, h2)); i = j
    }
    return o
  }
  const evalIf = (txt: string, n: number): boolean => {
    const t = lex(txt.replace(/defined\s*\(?\s*(\w+)\s*\)?/g, (_, k) => mac.has(k) ? '1' : '0'), n), e = expand(t, new Set()).map(x => x.t === 'id' ? '0' : x.t === 'num' ? String(Number(x.v.replace(/[uUlLfF]+$/, ''))) : x.v); let p = 0
    const PR: Record<string, number> = { '||': 1, '&&': 2, '==': 3, '!=': 3, '<': 4, '>': 4, '<=': 4, '>=': 4, '+': 5, '-': 5, '*': 6, '/': 6 }
    const un = (): number => { const x = e[p++]; if (x === '!') return +!un(); if (x === '-') return -un(); if (x === '(') { const v = bin(0); p++; return v } return Number(x) || 0 }
    const bin = (m: number): number => { let l = un(); while (PR[e[p]] > m) { const op = e[p++], r = bin(PR[op]); l = op === '||' ? +!!(l || r) : op === '&&' ? +!!(l && r) : op === '==' ? +(l === r) : op === '!=' ? +(l !== r) : op === '<' ? +(l < r) : op === '>' ? +(l > r) : op === '<=' ? +(l <= r) : op === '>=' ? +(l >= r) : op === '+' ? l + r : op === '-' ? l - r : op === '*' ? l * r : l / r } return l }
    return !!bin(0)
  }
  const lines = s.split('\n'); let buf: string[] = [], bufLine = 1
  const flush = (next: number) => { if (buf.length) out.push(...lex(buf.join('\n'), bufLine)); buf = []; bufLine = next }
  const pend: { at: number }[] = []; void pend
  for (let k = 0; k < lines.length; k++) {
    let l = lines[k]
    if (!/^\s*#/.test(l)) { if (!buf.length) bufLine = k + 1; buf.push(on() ? l : ''); continue }
    const n = k + 1; while (l.endsWith('\\') && k + 1 < lines.length) l = l.slice(0, -1) + ' ' + lines[++k]
    // makrolar tanımlandığı yerden sonra geçerli: önce birikeni aç
    flush(k + 2); const done = out.splice(0); exp.push(...expand(done, new Set()))
    const m = l.match(/^\s*#\s*(\w+)\s*(.*)$/); if (!m) continue; const [, d, r] = m
    if (d === 'ifdef' || d === 'ifndef' || d === 'if') { const par = on(), v = par && (d === 'if' ? evalIf(r, n) : mac.has(r.trim()) === (d === 'ifdef')); stack.push({ on: v, done: v, par }) }
    else if (d === 'elif' || d === 'else') { const t = stack.at(-1); if (!t) throw new CodeError(`#${d} için #if yok.`, n); const v = t.par && !t.done && (d === 'else' || evalIf(r, n)); t.on = v; t.done ||= v }
    else if (d === 'endif') { if (!stack.pop()) throw new CodeError('#endif için #if yok.', n) }
    else if (!on()) continue
    else if (d === 'define') { const q = r.match(/^(\w+)(\(([^)]*)\))?\s*(.*)$/); if (!q) throw new CodeError('#define hatalı.', n); if (!q[2] && /;\s*$/.test(q[4])) throw new CodeError(`#define ${q[1]} satırının sonunda noktalı virgül olmamalı.`, n, 'Sondaki ; işaretini sil.'); if (!q[2] && /^=/.test(q[4])) throw new CodeError(`#define içinde = kullanılmaz.`, n, `Şöyle yaz: #define ${q[1]} ${q[4].slice(1).trim()}`); mac.set(q[1], { args: q[2] ? q[3].split(',').map(x => x.trim()).filter(Boolean) : undefined, body: lex(q[4], n) }) }
    else if (d === 'undef') mac.delete(r.trim())
    else if (d === 'include') { const q = r.match(/[<"]([^>"]+)[>"]/); if (!q) throw new CodeError('#include satırı hatalı.', n, 'Örnek: #include <Servo.h>'); includes.push({ name: q[1], line: n }); const h = q[1].replace(/^.*\//, ''), K = kaynak(h); if (K && !alinan.has(h)) { alinan.add(h); const alt = preprocess(K, defs0, alinan); for (const t of alt.toks) if (t.t !== 'eof') exp.push({ ...t, n }); for (const [k, v] of alt.mac) if (!mac.has(k)) mac.set(k, v as Mac) } }
    else if (d === 'error') throw new CodeError('#error: ' + r, n)
  }
  flush(0); exp.push(...expand(out, new Set()))
  if (stack.length) throw new CodeError('#if bloğu #endif ile kapatılmamış.', lines.length)
  const last = lines.length; exp.push({ t: 'eof', v: '', n: last }); return { toks: exp, includes, mac }
}
export function pre(src: string, d: Record<string, string>) { return preprocess(src, d) }
