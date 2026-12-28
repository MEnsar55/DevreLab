import { useEffect, useMemo, useState } from 'react'
import { dil } from '../core/ceviri'
import { duzelt } from '../core/pcb/duzelt'
import type { GucHat, Pcb } from '../core/pcb/pcb'
import type { Kontrol } from '../core/pcb/uretim'
import { edit, getS, toast } from './store'
import { denetle } from './usePcb'
const v1 = (v: number, n = 1) => dil.en ? v.toFixed(n) : v.toFixed(n).replace('.', ',')
const DUZ = { klemens: 'Klemens yap', kondansator: 'Kondansatör ekle', delik: 'Köşelere delik koy', bakir: '2 oz bakır yap' }, IS = { ok: '✓', uyari: '!', hata: '✕' }
/** Siparişten önceki son denetim: her satır bir soru, yanında düzeltmesi */
export function Denetim({ b, mesgul, git, indir, delikKoy, kapat }: { b: Pcb; mesgul: boolean; git: (q: [number, number]) => void; indir: () => void; delikKoy: () => void; kapat: () => void }) {
  const [K, setK] = useState<Kontrol[] | null>(null), [e, setE] = useState('')
  useEffect(() => { setK(null); setE(''); if (mesgul) return; let var_ = true; const d = denetle(b); d.son.then(k => { if (var_) setK(k) }, x => { if (var_) setE(x.message) }); return () => { var_ = false; d.birak() } }, [b, mesgul])
  const uygula = (L: Kontrol[]) => { const { doc, cc } = getS(), yerli = b.feet.some(f => new RegExp('^\\s*' + f.c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s', 'm').test(doc.pcb)), M = L.filter(k => k.is && !(yerli && k.is.ne === 'delik')), y = duzelt(doc.devre, doc.pcb, cc, b, M); if (M.length) edit(() => y, ''); else if (L.some(k => k.is?.ne === 'delik')) return delikKoy(); toast(`${M.length} düzeltme yapıldı. Ctrl+Z geri alır.`) }
  const h = K?.filter(k => k.durum === 'hata').length ?? 0, u = K?.filter(k => k.durum === 'uyari').length ?? 0, L = K?.filter(k => k.is) ?? []
  return <div className="insp denetim" role="region" aria-label="Baskı denetimi"><div className="row bas"><h2>Baskı denetimi</h2><button className="kapa" aria-label="Kapat" onClick={kapat}>×</button></div>
    {e ? <p className="sonuc no">Hesaplanamadı</p> : !K ? <p className="sonuc is">Dosyalar üretilip geri okunuyor…</p> : <p className={'sonuc ' + (h ? 'no' : u ? 'uy' : 'ok')}>{h ? `Gönderme: ${h} sorun var` : u ? `Gönderilebilir, ${u} öneri var` : 'Baskıya hazır'}</p>}
    {K && <ul>{[...K].sort((a, c) => 'huo'.indexOf(a.durum[0]) - 'huo'.indexOf(c.durum[0])).map((k, i) => <li key={i} className={k.durum}><i>{IS[k.durum]}</i><div><b>{k.ad}</b><span>{k.ayrinti}</span>{k.coz && <small>{k.coz}</small>}{(k.is || k.xy) && <div className="row">{k.is && <button className="btn" onClick={() => uygula([k])}>{DUZ[k.is.ne]}</button>}{k.xy && <button className="btn" onClick={() => git(k.xy!)}>Göster</button>}</div>}</div></li>)}</ul>}
    {K && <div className="row">{L.length > 1 && <button className="btn" onClick={() => uygula(L)}>{`Hepsini düzelt (${L.length})`}</button>}<button className="btn pri" disabled={h > 0} onClick={indir}>Üretim dosyalarını indir</button></div>}</div>
}
const NE: Record<GucHat['ne'], string> = { yol: 'yol', gecis: 'geçiş', kol: 'ped kolu', alan: 'bakır alan' }
/** Akım ve ısı görünümü: hatların yükü, gerilim düşümü ve kartın sıcaklığı */
export function GucPanel({ b, git, vur, kapat }: { b: Pcb; git: (q: [number, number]) => void; vur: (n: number) => void; kapat: () => void }) {
  const g = b.guc; return <div className="insp denetim" role="region" aria-label="Akım ve ısı"><div className="row bas"><h2>Akım ve ısı</h2><button className="kapa" aria-label="Kapat" onClick={kapat}>×</button></div>
    {!g?.hatlar.length ? <p className="tur">0,3 A üstü akım taşıyan hat yok.</p> : <><p className="tur">{`Bütün yükler aynı anda çalışırken bakır, kartı en çok ${v1(g.isi.en)} °C ısıtır.`}</p>
      <table className="gucts"><thead><tr><th>Hat</th><th>Akım</th><th>Yük</th><th>Düşüm</th></tr></thead><tbody>{g.hatlar.map(h => <tr key={h.net} className={h.oran > 1.02 ? 'no' : ''} title={`${v1(h.neA)} A · ${NE[h.ne]}`} onPointerEnter={() => vur(h.net)} onPointerLeave={() => vur(-1)} onClick={() => git(h.xy)}><td>{h.ad}</td><td>{v1(h.A)} A</td><td><span className="cubuk"><i style={{ width: Math.min(100, h.oran * 100) + '%' }} /></span>%{Math.round(h.oran * 100)}</td><td>{v1(h.dusum * 1000, 0)} mV</td></tr>)}</tbody></table>
      <small className="tur">Yük, en dar yerin 10 °C ısınma sınırına oranıdır. Satıra tıkla, yerini göster. Parçaların kendi ısısı hesaba katılmaz.</small></>}</div>
}
/** Isı haritası resmi: açık sarıdan kırmızıya, en sıcak yere göre */
export function useIsi(b: Pcb, acik: boolean): string { return useMemo(() => { const q = b.guc?.isi; if (!acik || !q || !(q.en > 0)) return ''; const c = document.createElement('canvas'); c.width = q.w; c.height = q.h; const x = c.getContext('2d')!, I = x.createImageData(q.w, q.h), en = Math.max(q.en, 5); for (let i = 0; i < q.T.length; i++) { const t = Math.min(1, q.T[i] / en); I.data[i * 4] = 255; I.data[i * 4 + 1] = Math.round(220 * (1 - t)); I.data[i * 4 + 2] = Math.round(70 * (1 - t)); I.data[i * 4 + 3] = Math.round(215 * t) } x.putImageData(I, 0, 0); return c.toDataURL() }, [b, acik]) }
