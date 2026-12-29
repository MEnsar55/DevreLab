import { useEffect, useRef } from 'react'
import { kamKare, kamSec, useKam } from './kamera'
import { getS, useS } from './store'
/** Kartı seçince çıkan küçük önizleme ve kaynak seçimi */
export function KameraSec({ id }: { id: string }) {
  const { tip, ad } = useKam(), run = useS(s => s.running), c = useRef<HTMLCanvasElement>(null), d = useRef<HTMLInputElement>(null)
  useEffect(() => { const ciz = () => { const x = c.current?.getContext('2d'); if (x) { const I = x.createImageData(160, 120); I.data.set(kamKare(id, 160, 120, getS().world?.t ?? 4e5)); x.putImageData(I, 0, 0) } }; ciz(); if (!run && tip !== 'foto') return; const t = setInterval(ciz, 120); return () => clearInterval(t) }, [id, tip, ad, run])
  return <div className="kamsec"><b>Kameranın gördüğü</b><canvas ref={c} width={160} height={120} role="img" aria-label="Kameranın gördüğü" />
    <div className="row"><button className={'btn' + (tip === 'sahne' ? ' pri' : '')} onClick={() => void kamSec('sahne')}>Deneme</button><button className={'btn' + (tip === 'foto' ? ' pri' : '')} onClick={() => d.current?.click()}>Fotoğraf</button><button className={'btn' + (tip === 'canli' ? ' pri' : '')} title="Görüntü bilgisayarından çıkmaz" onClick={() => void kamSec('canli')}>Kameram</button></div>
    {tip === 'foto' && <p className="tur" translate="no">{ad}</p>}{tip === 'canli' && !run && <p className="tur">Çalıştır'a basınca kameran açılır.</p>}<input ref={d} type="file" accept="image/*" hidden onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void kamSec('foto', f) }} /></div>
}
