import { findPin, suggest } from './dsl'
import { senaryoTr, sozTr } from './ingilizce'
import type { Circuit, Diag } from './types'
import { World } from './sim/world'
import { u8 } from './mcu/runtime'
/** ```senaryo bloğu: devreyi kendi kendine deneyen testler. */
export interface Adim { line: number; text: string; ok: boolean | null; msg: string; t: number }
type Op = { line: number; text: string; run: (w: World) => [boolean, string] | null; us?: number }
export function parseSenaryo(src: string, cc: Circuit): { ops: Op[]; diags: Diag[] } {
  const ops: Op[] = [], diags: Diag[] = [], by = new Map(cc.comps.map(c => [c.id.toLowerCase(), c]))
  src.split('\n').forEach((raw, i) => {
    const ham = raw.replace(/(^|\s)#.*$/, '').trim(), s = senaryoTr(ham), line = i + 1; if (!s) return; let m: RegExpMatchArray | null
    const err = (msg: string, coz?: string) => { diags.push({ sev: 'hata', kod: 'SENARYO', msg, coz, line, src: 'senaryo' }) }
    const comp = (n: string) => { const c = by.get(n.toLowerCase()); if (!c) { const g = suggest(n, cc.comps.map(c => c.id)); err(`"${n}" adında parça yok.`, g ? `Bunu mu demek istedin: ${g}` : undefined) } return c }
    const op = (run: Op['run'], us?: number) => ops.push({ line, text: ham, run, us })
    if ((m = s.match(/^bekle\s+([\d.]+)\s*(ms|sn|s|us)?$/i))) { op(() => null, +m[1] * ({ us: 1, ms: 1000, sn: 1e6, s: 1e6 } as any)[(m[2] || 'ms').toLowerCase()]); return }
    if ((m = s.match(/^(bas|b[ıi]rak)\s+(\S+)$/i))) { const c = comp(m[2]); if (!c) return; const inp = cc.defs.get(c.id)!.inputs?.find(x => x.tip === 'dugme' || x.tip === 'anahtar'); if (!inp) return err(`${c.id} basılabilir bir parça değil.`); const v = /^bas$/i.test(m[1]) ? 1 : 0; op(w => { w.setInput(c.id, inp.k, v); return null }); return }
    if ((m = s.match(/^ayarla\s+(\S+?)[.\s]+(\S+)\s*=?\s*(\S+)$/i))) { const c = comp(m[1]); if (!c) return; const L = cc.defs.get(c.id)!.inputs ?? [], inp = L.find(x => x.k.toLowerCase() === m![2].toLowerCase()) ?? L.find(x => x.k === sozTr(m![2]) || x.k === sozTr(m![2].toLowerCase())); if (!inp) return err(`${c.id} parçasının "${m[2]}" ayarı yok.`, 'Ayarlar: ' + L.map(x => x.k).join(', ')); const v = inp.tip === 'tuslar' ? m[3] : Number(m[3]); if (Number.isNaN(v)) return err(`"${m[3]}" sayı değil.`); op(w => { w.setInput(c.id, inp.k, v); return null }); return }
    if ((m = s.match(/^yaz\s+(?:(\S+)\s+)?"(.*)"$/i))) { const t = m[2].replace(/\\n/g, '\n'), id = m[1]; op(w => { const b = w.boards.find(b => !id || b.c.id === id); b?.sketch?.R.o.Serial.recv(t); return null }); return }
    if ((m = s.match(/^internet\s+"(.+?)"\s+(?:(\d{3})\s+)?"(.*)"$/i))) { const y = { parca: m[1], status: +(m[2] ?? 200), body: m[3].replace(/\\"/g, '"') }; op(w => { w.ag.taklit = [y, ...w.ag.taklit.filter(x => x.parca !== y.parca)]; return null }); return }
    if ((m = s.match(/^istek\s+(?:(GET|POST)\s+)?"(.+?)"(?:\s+"(.*)")?$/i))) { const q = { method: (m[1] ?? (m[3] ? 'POST' : 'GET')).toUpperCase(), path: m[2].startsWith('/') ? m[2] : '/' + m[2], body: m[3] ?? '' }; op(w => { const L = [...w.web.values()][0]; w.webSon = null; if (!L) return [false, 'Kartta açık bir web sunucusu yok.']; L.push({ ...q, cevap: (status, tur, body) => { w.webSon = { status, tur, body } } }); for (let i = 0; i < 100 && !w.webSon; i++) w.run(20000); return w.webSon ? null : [false, 'Kart yanıt vermedi.'] }); return }
    // sanal telefon: Bluetooth, SMS, arama
    const tel = (f: (w: World) => string) => op(w => { const h = f(w); return h ? [false, h] : null }), kac = (q: string) => q.replace(/\\n/g, '\n').replace(/\\r/g, '\r'), var_ = (o: string, t: string): [boolean, string] => [o.includes(t), o.includes(t) ? 'bulundu' : `Telefonda yok. Son: "${o.trim().slice(-60)}"`]
    if ((m = s.match(/^bluetooth\s+(ba[ğg]lan|kes)(?:\s+(\S+))?$/i))) { const id = m[2], b = /^b/i.test(m[1]); tel(w => { if (b) return w.tel.baglan(id); w.tel.kes(id); return '' }); return }
    if ((m = s.match(/^bluetooth\s+yaz\s+(?:(\S+)\s+)?"(.*)"$/i))) { const id = m[1], t = kac(m[2]); tel(w => { const k = id ?? [...w.tel.bt].find(x => x[1].bagli)?.[0] ?? [...w.tel.bt.keys()][0] ?? '', h = w.tel.bt.get(k)?.bagli ? '' : w.tel.baglan(k); return h || w.tel.btYaz(k, t) }); return }
    if ((m = s.match(/^kontrol\s+bluetooth\s+"(.*)"$/i))) { const t = kac(m[1]); op(w => var_([...w.tel.yazi.keys()].map(k => w.tel.metin(k, 'kart')).join('\n'), t)); return }
    if ((m = s.match(/^sms\s+(?:"?(\+?\d{3,15})"?\s+)?"(.*)"$/i))) { const no = m[1], t = kac(m[2]); tel(w => w.tel.smsYolla(t, no)); return }
    if ((m = s.match(/^kontrol\s+sms\s+"(.*)"$/i))) { const t = kac(m[1]); op(w => var_(w.tel.sms.filter(x => x.yon === 'gelen').map(x => x.metin).join('\n'), t)); return }
    if ((m = s.match(/^ara(?:\s+"?(\+?\d{3,15})"?)?$/i))) { const no = m[1]; tel(w => w.tel.ara(no)); return } if (/^aramay[ıi]\s+a[çc]$/i.test(s)) { tel(w => w.tel.ac()); return } if (/^aramay[ıi]\s+kapat$/i.test(s)) { tel(w => w.tel.kapat()); return } if ((m = s.match(/^tu[şs]\s+([\d*#])$/i))) { const k = m[1]; tel(w => w.tel.tus(k)); return }
    if ((m = s.match(/^kontrol\s+arama\s+([çc]al[ıi]yor|a[çc][ıi]k|yok)$/i))) { const k = m[1].toLowerCase()[0]; op(w => { const a = w.tel.arama; return [k === 'y' ? !a : k === 'a' ? a?.durum === 'acik' : a?.durum === 'caliyor', !a ? 'arama yok' : a.durum === 'acik' ? 'arama açık' : 'çalıyor'] }); return }
    if ((m = s.match(/^kontrol\s+web\s+(?:"(.*)"|(\d{3}))$/i))) { const t = m[1], k = m[2]; op(w => !w.webSon ? [false, 'Önce istek "/" yaz.'] : k ? [w.webSon.status === +k, `durum ${w.webSon.status}`] : [w.webSon.body.includes(t), w.webSon.body.includes(t) ? 'bulundu' : `Yanıt: "${w.webSon.body.slice(0, 80)}"`]); return }
    if ((m = s.match(/^kontrol\s+seri(?:\s+(\S+))?\s+"(.*)"$/i))) { const id = m[1], t = m[2]; op(w => { const o = u8([...w.serial.entries()].filter(([k]) => !id || k === id).map(x => x[1]).join('')); return [o.includes(t), o.includes(t) ? 'bulundu' : `Seri çıktıda yok. Son satır: "${o.trim().split('\n').pop()?.slice(-60) ?? ''}"`] }); return }
    if ((m = s.match(/^kontrol\s+(\S+)\s+"(.*)"$/i))) { const c = comp(m[1]), t = m[2]; if (!c) return; op(w => { const l = w.views.get(c.id)?.lcd; if (!l) return [false, 'Bu parça yazı göstermiyor.']; const o = l.on ? l.r.join('|') : ''; return [o.includes(t), `Ekranda: "${o}"`] }); return }
    if ((m = s.match(/^kontrol\s+(\S+)\s+(yan[ıi]yor|yan[ıi]k|s[öo]n[üu]k|[öo]t[üu]yor|sessiz|d[öo]n[üu]yor|duruyor|[çc]ekili|a[çc][ıi]k|kapal[ıi]|b[ıi]rak[ıi]lm[ıi][şs])$/i))) { const c = comp(m[1]); if (!c) return; const k = m[2].toLowerCase().replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ç/g, 'c').replace(/ş/g, 's'); op(w => { const v = w.views.get(c.id) ?? {}, on = v.on ?? v.led ?? 0; switch (k) { case 'yaniyor': case 'yanik': return [on > 0.15, `parlaklık %${Math.round(on * 100)}`]; case 'sonuk': return [!(on > 0.05), `parlaklık %${Math.round(on * 100)}`]; case 'otuyor': return [v.freq > 0, `frekans ${Math.round(v.freq || 0)} Hz`]; case 'sessiz': return [!(v.freq > 0), `frekans ${Math.round(v.freq || 0)} Hz`]; case 'donuyor': return [Math.abs(v.rpm) > 50, `${Math.round(v.rpm || 0)} rpm`]; case 'duruyor': return [!(Math.abs(v.rpm) > 50), `${Math.round(v.rpm || 0)} rpm`]; case 'acik': return [!!v.on, v.on ? 'açık' : 'kapalı']; case 'kapali': return [!v.on, v.on ? 'açık' : 'kapalı']; case 'cekili': return [!!v.on, v.on ? 'çekili' : 'bırakılmış']; default: return [!v.on, v.on ? 'çekili' : 'bırakılmış'] } }); return }
    if ((m = s.match(/^kontrol\s+(\S+?)(?:\s+(a[çc][ıi]|ak[ıi]m|gerilim|devir))?\s*(<=|>=|<|>|~|=)\s*(-?[\d.]+)\s*(mV|V|mA|A|°|rpm)?$/i))) {
      const [, who, q, cmp, num, un] = m, scale = un === 'mV' || un === 'mA' ? 1e-3 : 1, T = +num * scale, dot = who.indexOf('.'), c = comp(dot < 0 ? who : who.slice(0, dot)); if (!c) return; const d = cc.defs.get(c.id)!; let get: (w: World) => number
      if (dot > 0) { const p = findPin(d, who.slice(dot + 1)); if (!p) return err(`${c.id} üzerinde "${who.slice(dot + 1)}" pini yok.`); get = w => { const n = w.nodeOf[w.nl.at(c.id, p.n)], b = w.boards[0]; return n < 0 ? NaN : w.s.v(n) - (b ? w.s.v(b.gnd) : 0) } }
      else { const k = (q || '').toLowerCase()[0]; const f = (q || '').toLowerCase(); void k; get = w => { const v = w.views.get(c.id) ?? {}; return f.startsWith('ak') ? v.on_i ?? v.i ?? NaN : f.startsWith('ger') ? v.v ?? NaN : f.startsWith('dev') ? v.rpm ?? NaN : v.ang ?? v.v ?? v.i ?? v.rpm ?? NaN } }
      op(w => { const v = get(w), tol = Math.max(Math.abs(T) * 0.08, un === '°' || /^a[çc]/i.test(q || '') ? 3 : 0.05 * scale); const ok = cmp === '<' ? v < T : cmp === '>' ? v > T : cmp === '<=' ? v <= T : cmp === '>=' ? v >= T : Math.abs(v - T) <= tol; return [ok, `ölçülen: ${Number.isNaN(v) ? 'yok' : +(v / scale).toPrecision(4)} ${un || ''}`] }); return
    }
    if (/^kontrol\s+hata\s*yok$/i.test(s)) { op(w => { const e = w.diags.filter(d => d.sev === 'hata'); return [!e.length, e[0]?.msg ?? 'temiz'] }); return }
    err(`Senaryo satırı anlaşılamadı: "${ham}"`, 'Örnekler: bekle 500ms | bas btn1 | ayarla pot1.konum 80 | kontrol led1 yanıyor | kontrol seri "Merhaba" | kontrol uno.A0 > 2V')
  })
  return { ops, diags }
}
export function runSenaryo(cc: Circuit, codes: Record<string, string>, src: string): { adimlar: Adim[]; diags: Diag[]; simDiags: Diag[]; ok: boolean } {
  const { ops, diags } = parseSenaryo(src, cc); if (diags.length) return { adimlar: [], diags, simDiags: [], ok: false }
  const w = new World(cc, codes), ad: Adim[] = []; let ok = true
  for (const o of ops) { if (o.us) { let left = Math.min(o.us, 120e6); while (left > 0) { const n = Math.min(20000, left); w.run(n); left -= n } } const r = o.run(w); if (r && !r[0]) ok = false; ad.push({ line: o.line, text: o.text, ok: r ? r[0] : null, msg: r?.[1] ?? '', t: w.t / 1000 }) }
  return { adimlar: ad, diags: [], simDiags: w.diags, ok }
}
