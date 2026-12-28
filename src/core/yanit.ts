import { baglantiVar } from './dsl'
import { norm } from './registry'
import { t as cev } from './ceviri'
const KOD = ['cpp', 'c++', 'ino', 'arduino', 'kod', 'c', 'python', 'py', 'micropython'], DEVRE = ['devre', 'circuit']
const BILINEN = new Set([...DEVRE, ...KOD, 'senaryo', 'test', 'kart', 'board', 'parca', 'part', 'yerlesim', 'layout', 'pcb', 'sistem', 'system', 'malzeme', 'materials', 'sekil', 'shape'])
const CIT = /^[ \t]*(`{3,}|~{3,})[ \t]*([^`]*?)[ \t]*$/
const devreMi = (s: string) => baglantiVar(s) && /^\s*[\p{L}_][\p{L}\w-]*\s*=\s*\S/mu.test(s)
/** Bütün dosya tek bir ```md bloğuna konmuşsa içini verir. İçteki bloklar da üç tırnaklıysa doğru kapanışı bulur. */
function disKap(t: string): string {
  for (const m of t.matchAll(/^[ \t]*(`{3,}|~{3,})[ \t]*(md|markdown)?[ \t]*$/gim)) {
    if (!m[2] && m[1].length < 4) continue
    const L = t.slice(m.index! + m[0].length + 1).split('\n'); let ic = false, son = L.length
    for (let i = 0; i < L.length; i++) {
      const c = L[i].match(CIT); if (!c) continue
      if (m[1].length > 3 || m[1][0] === '~') { if (!c[2] && c[1][0] === m[1][0] && c[1].length >= m[1].length) { son = i; break } }
      else if (c[2]) ic = true; else if (ic) ic = false; else { son = i; break }
    }
    const s = L.slice(0, son).join('\n'); if (/^[ \t]*(?:`{3,}|~{3,})[ \t]*(?:devre|circuit)\b/im.test(s)) return s
  }
  return t
}
/**
 * Yapay zekâ yanıtından proje dosyasını çıkarır: selamlama, açıklama, dış kod çerçevesi, düşünme metni ve
 * ilgisiz bloklar atılır; adsız ya da kapanmamış bloklar tamamlanır. İçinde devre yoksa null.
 */
export function yanitCoz(ham: string): string | null {
  const t = disKap(ham.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/[\u00a0\u2007\u202f]/g, ' ').replace(/[\u200b\u2060]/g, '').replace(/<think(?:ing)?>[\s\S]*?<\/think(?:ing)?>/gi, ''))
  const B: { info: string; govde: string[] }[] = []; let ac: { info: string; govde: string[]; k: string } | null = null, baslik = '', acik: string[] | null = null
  for (const l of t.split('\n')) {
    const c = l.match(CIT)
    if (ac) {
      if (c && c[1][0] === ac.k[0] && c[1].length >= ac.k.length && !c[2]) { B.push(ac); ac = null; continue }
      if (!c || !c[2] || !BILINEN.has(norm(c[2].split(/\s+/)[0]))) { ac.govde.push(l); continue }
      B.push(ac); ac = null // kapanışı unutulmuş: yeni blok başladı
    }
    if (c) { ac = { info: c[2], govde: [], k: c[1] }; if (acik) acik.push('\0'); continue }
    const h = !baslik && l.match(/^\s{0,3}#\s+(.+?)\s*#*$/); if (h) { baslik = h[1].replace(/\*\*/g, ''); acik = []; continue }
    if (acik && !acik.includes('\0')) acik.push(/^\s{0,3}#{2,}\s/.test(l) ? '\0' : l)
  }
  if (ac) B.push(ac)
  if (!B.length) return devreMi(t) ? t.trim() : null
  const dil = (i: string) => norm(i.split(/\s+/)[0] ?? '')
  if (!B.some(b => DEVRE.includes(dil(b.info)))) { const b = B.find(b => !BILINEN.has(dil(b.info)) && devreMi(b.govde.join('\n'))); if (!b) return null; b.info = 'devre' }
  if (!B.some(b => KOD.includes(dil(b.info)))) { const b = B.find(b => !dil(b.info) && /\bvoid\s+setup\s*\(/.test(b.govde.join('\n'))); if (b) b.info = 'cpp' }
  const ac2 = (acik ?? []).filter(l => l !== '\0').join('\n').replace(/<!--[\s\S]*?-->/g, '').replace(/^\s*(?:-{3,}|\*{3,})\s*$/gm, '').trim()
  return `# ${baslik || cev('Yapay zekâ devresi')}\n\n` + (ac2 ? ac2 + '\n\n' : '') + B.filter(b => BILINEN.has(dil(b.info))).map(b => {
    const g = b.govde.join('\n').replace(/^\n+|\s+$/g, ''), n = Math.min(...g.split('\n').filter(x => x.trim()).map(x => x.match(/^[ \t]*/)![0].length)), i = b.info.trim().split(/\s+/); i[0] = i[0].toLowerCase()
    return '```' + i.join(' ') + '\n' + (n > 0 && isFinite(n) ? g.split('\n').map(x => x.slice(n)).join('\n') : g) + '\n```\n'
  }).join('\n')
}
/** Açılan dosya: düzgün proje dosyasına dokunmaz, yapay zekâ yanıtı olduğu gibi kaydedilmişse ayıklar */
export const dosyaCoz = (s: string) => /^\uFEFF?\s*#\s/.test(s) ? s : yanitCoz(s) ?? s
