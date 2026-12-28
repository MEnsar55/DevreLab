import { dil, t } from '../ceviri'
import type { Cisim } from './carpisma'
import { satirKur, satirOku } from './sekil'
/** Karta ya da parçaya göre kutu: ölçüler değişken olarak yazılır, sonradan elle değiştirilebilir */
export interface KutuAyar { bosluk: number; duvar: number; kapak: 'oturan' | 'vidali' | 'yok'; hava: boolean }
export const KUTU_AYAR: KutuAyar = { bosluk: 2, duvar: 2, kapak: 'oturan', hava: true }
export interface KutuSonuc { kutu: string; kapak: string | null; /** Kapağın ve içindekinin sahnedeki yüksekliği */ yuk: number; z: number; notlar: string[] }
const n = (v: number) => String(+v.toFixed(2) || 0)
const DEG_EN: Record<string, string> = { kart_en: 'board_w', kart_boy: 'board_d', kart_ust: 'board_top', bosluk: 'gap', duvar: 'wall', ayak_h: 'post_h', ic_en: 'inner_w', ic_boy: 'inner_d', yuk: 'h', pay: 'play', en: 'w', boy: 'd', kol: 'arm', kal: 'thick', s_en: 'servo_w', s_boy: 'servo_d', vida_ara: 'screw_gap', cap: 'dia', gen: 'wide', dis: 'teeth', modul: 'mod' }
const degEn = (l: string) => l.replace(/"[^"]*"|#.*$|(?<![\w])[a-z_]+(?![\w=])/g, x => DEG_EN[x] ?? x)
/** Şekil metnini seçili dilde yazar; değişken adları da çevrilir */
export const dilde = (s: string) => !dil.en ? s : s.split('\n').map(l => { const q = satirOku(l); const [, a, , b] = l.match(/^(.*?)(\s*#\s*(.*))?$/)!; return q ? satirKur(q).slice(0, q.yorum ? -q.yorum.length : undefined) + (b ? ' # ' + t(b) : '') : b ? (a.trim() ? a.replace(/^kullan /, 'use ') + ' # ' : '# ') + t(b) : l.replace(/^kullan /, 'use ') }).map(degEn).join('\n')
const vidaSec = (r: number) => r >= 2 ? 'M4' : r >= 1.45 ? 'M3' : r >= 1.2 ? 'M2.5' : r >= 0.95 ? 'M2' : ''
export function kutula(c: Cisim, A: KutuAyar = KUTU_AYAR): KutuSonuc {
  const K = c.kutular, kart = K.find(k => k.tur === 'kart') ?? K[0], w = Math.max(...K.filter(k => k.tur !== 'bacak').map(k => Math.max(k.m[0] + k.h[0], k.h[0] - k.m[0]))) * 2, h = Math.max(...K.filter(k => k.tur !== 'bacak').map(k => Math.max(k.m[1] + k.h[1], k.h[1] - k.m[1]))) * 2, ust = Math.max(...K.map(k => k.m[2] + k.h[2])), altta = Math.max(0, -Math.min(...K.map(k => k.m[2] - k.h[2]))), notlar: string[] = []
  // ---- soket hangi kenardan çıkıyor
  const S = c.soketler.flatMap(s => { const x = kart.h[0], y = kart.h[1], T = { sag: s.m[0] + s.h[0] - x, sol: s.h[0] - s.m[0] - x, arka: s.m[1] + s.h[1] - y, on: s.h[1] - s.m[1] - y } as const, [yuz, tas] = (Object.entries(T) as ['sag' | 'sol' | 'arka' | 'on', number][]).sort((a, b) => b[1] - a[1])[0]; return tas > 0.5 ? [{ yuz, ad: s.etiket ?? s.ad, u: yuz === 'sag' ? s.m[1] : yuz === 'sol' ? -s.m[1] : yuz === 'arka' ? -s.m[0] : s.m[0], z: s.m[2], en: 2 * (yuz === 'sag' || yuz === 'sol' ? s.h[1] : s.h[0]) + 1, yuk: 2 * s.h[2] + 1 }] : [] })
  // köşe vidaları soketin önüne gelmeyecek tarafa konur
  const say = (a: string, b: string, yari: number) => S.filter(s => s.yuz === a || s.yuz === b).reduce((n, s) => n + 1 + (Math.abs(s.u) + s.en / 2 > yari - 4.5 ? 100 : 0), 0), vx = say('sag', 'sol', h / 2) <= say('on', 'arka', w / 2), D = c.delikler.map(d => ({ ...d, v: vidaSec(d.r) })), ayakli = D.filter(d => d.v), ayak = Math.max(5, Math.ceil(altta + 2)), P = (x: string) => A.kapak === 'vidali' ? x : ''
  if (c.tahmin || K.some(k => k.tahmin)) notlar.push('Bazı parçaların ölçüsü tahmini; basmadan önce ölç.'); if (!ayakli.length) notlar.push('Kartta vida deliği yok; köşelerine destek kondu.')
  const L = [c.ad === 'pcb' ? '# Karta göre kutu' : '# Parçaya göre kutu', `kart_en = ${n(w)}`, `kart_boy = ${n(h)}`, `kart_ust = ${n(ust)} # Kartın altından en yüksek parçaya`, `bosluk = ${n(A.bosluk)} # Kartın çevresinde kalan boşluk`, `duvar = ${n(A.duvar)}`, `ayak_h = ${ayak} # Kartın altında kalan boşluk`,
    `ic_en = kart_en+2*bosluk${vx ? P('+14') : ''}`, `ic_boy = kart_boy+2*bosluk${vx ? '' : P('+14')}`, `yuk = duvar+ayak_h+kart_ust+${A.kapak === 'oturan' ? Math.max(3, A.bosluk) + 1 : A.bosluk + 1}`, `z0 = duvar+ayak_h-yuk/2 # Kartın altı, duvarın ortasından`, '', 'kutu ic_en+2*duvar,ic_boy+2*duvar,yuk yuvarla=duvar+1 kalinlik=duvar acik=ust']
  for (const v of new Set(ayakli.map(d => d.v))) { const G = ayakli.filter(d => d.v === v), xs = [...new Set(G.map(d => n(Math.abs(d.p[0]))))], ys = [...new Set(G.map(d => n(Math.abs(d.p[1]))))]; if (G.length === 4 && xs.length === 1 && ys.length === 1) L.push(`ayak ${v} h=ayak_h @ 0,0,duvar tekrar=2x2 ara=${n(+xs[0] * 2)},${n(+ys[0] * 2)}`); else for (const d of G) L.push(`ayak ${v} h=ayak_h @ ${n(d.p[0])},${n(d.p[1])},duvar`) }
  if (!ayakli.length) L.push('kutu 4,4,ayak_h @ 0,0,duvar tekrar=2x2 ara=kart_en-4,kart_boy-4')
  for (const s of S) L.push(`pencere ${n(s.en)},${n(s.yuk)} yuvarla=1 yuz=${s.yuz} @ ${n(s.u)},z0+${n(s.z)} # ${s.ad}`)
  const vy = 'tekrar=2x2 ara=ic_en-5,ic_boy-5'; if (A.kapak === 'vidali') L.push(`ayak M3 h=yuk-duvar dis=7 derin=12 @ 0,0,duvar ${vy}`)
  if (A.hava) { const bos = (['on', 'arka', 'sag', 'sol'] as const).filter(y => !S.some(s => s.yuz === y)), y = bos.find(b => (b === 'on' || b === 'arka') === w >= h) ?? bos[0]; if (y) { const u = y === 'on' || y === 'arka' ? 'ic_en' : 'ic_boy'; L.push(`izgara ${u}*0.5,min(yuk*0.4,16) tur=cizgi cap=2.4 yuz=${y}`) } }
  const yuk = A.duvar + ayak + ust + (A.kapak === 'oturan' ? Math.max(3, A.bosluk) + 1 : A.bosluk + 1), kapak = A.kapak === 'yok' ? null : ['kullan kutu', 'pay = 0.15 # Kapağın kenarlardan boşluğu', 'kutu ic_en+2*duvar,ic_boy+2*duvar,duvar yuvarla=duvar+1', ...(A.kapak === 'oturan' ? ['kutu ic_en-2*pay,ic_boy-2*pay,3 yuvarla=1 kalinlik=1.6 acik=iki @ 0,0,-3'] : [`delik M3 kafa=havsa ${vy}`])].join('\n')
  return { kutu: dilde(L.join('\n')), kapak: kapak && dilde(kapak), yuk: +yuk.toFixed(2), z: A.duvar + ayak, notlar }
}
/** Başlangıç için hazır gövdeler */
export const HAZIR: { ad: string; kisa: string; metin: string }[] = [
  { ad: 'Boş kutu', kisa: 'kutu', metin: 'en = 80\nboy = 60\nyuk = 30\nduvar = 2\n\nkutu en,boy,yuk yuvarla=4 kalinlik=duvar acik=ust\nayak M3 h=5 @ 0,0,duvar tekrar=2x2 ara=en-16,boy-16\npencere usb-c yuz=sol' },
  { ad: 'L braket', kisa: 'braket', metin: 'en = 30\nkol = 40\nkal = 4\n\nkutu kol,en,kal @ kol/2,0\nkutu kal,en,kol @ kal/2,0\nkama 14,kal,14 @ kal+7,0,kal tekrar=1x2 ara=1,en-kal\ndelik M4 kafa=havsa yuz=ust derin=hepsi @ 6-kol/2+20,0,kal-kol\ndelik M4 yuz=sag derin=hepsi @ 0,8' },
  { ad: 'Servo yuvası (SG90)', kisa: 'servo-yuvasi', metin: '# Servonu ölç, gerekirse değiştir\ns_en = 23.2\ns_boy = 12.6\nvida_ara = 27.8\n\nkutu 42,22,4 yuvarla=3\npencere s_en,s_boy derin=hepsi\ndelik 1.8 derin=hepsi tekrar=2 ara=vida_ara' },
  { ad: 'Tekerlek', kisa: 'tekerlek', metin: 'cap = 65\ngen = 10\n\nsilindir cap,gen pah=1\n- boru cap-10,22,gen-6 @ 0,0,6\ndelik 8 derin=hepsi cember=6,42\nsilindir 14,gen+4\ndelik 5 derin=hepsi' },
  { ad: 'Dişli', kisa: 'disli', metin: 'dis = 24\nmodul = 1.5\n\ndisli dis,modul,6 delik=5\nsilindir 14,10\ndelik 5 derin=hepsi' },
  { ad: 'Potansiyometre düğmesi', kisa: 'dugme', metin: '# Düz yüzlü 6 mm mil için\ncap = 22\n\nsilindir cap,14 kenar=2,0\n- silindir 1.6,20 cember=18,cap+0.6 @ 0,0,-2\n- silindir 6.2,11 @ 0,0,-1\nkutu 5,1.6,10 @ 0,2.4\n- kutu 1.2,8,1 @ 0,6,13.4' },
  { ad: 'Yuvarlak kutu', kisa: 'yuvarlak-kutu', metin: 'cap = 60\nyuk = 25\nduvar = 2\n\nsilindir cap,yuk kalinlik=duvar acik=ust kenar=0,1\nayak M2.5 h=5 @ 0,0,duvar cember=3,cap-18\npencere usb-c yuz=on' },
  { ad: 'İsimlik', kisa: 'isimlik', metin: 'kutu 90,24,3 yuvarla=4\nyazi "DevreLab" boy=12 h=1.2 yuz=ust @ 4,0\ndelik 5 @ -40,0' }
]
