import { useEffect, useRef, useState } from 'react'
import { fmtVal } from '../core/parts'
import { Kayit } from '../core/sim/kayit'
import { getS, setS, useS } from './store'
const SURE = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000], ms = (x: number) => x < 1000 ? x + ' ms' : x / 1000 + ' sn'
type Olcum = NonNullable<ReturnType<Kayit['olc']>>
/** Çizim ve örnekleme React'ten bağımsızdır: ekran saniyede en çok 30 kez yalnız tuvali yeniler, sayılar 4 kez. */
export function Osilo() {
  const probes = useS(s => s.probes), w = useS(s => s.world), [win, setWin] = useState(50), [trig, setTrig] = useState(true), [dondu, setDondu] = useState(false), [olcum, setOlcum] = useState<(Olcum | null)[]>([]), cv = useRef<HTMLCanvasElement>(null), kay = useRef<Kayit | null>(null), fare = useRef(-1), ist = useRef({ win, trig, dondu, probes, t: 0 })
  ist.current.win = win; ist.current.trig = trig; ist.current.dondu = dondu; ist.current.probes = probes
  useEffect(() => {
    if (!w) return // durunca son görüntü ekranda kalır
    const n = probes.map(p => w.nodeOf[p.net] ?? -1), g = w.boards[0]?.gnd ?? -1, K = kay.current = new Kayit(n.length), d = new Float32Array(n.length)
    const al = (t: number) => { if (ist.current.dondu) return; const z = g >= 0 ? w.s.v(g) : 0; for (let i = 0; i < d.length; i++) d[i] = n[i] < 0 ? 0 : w.s.v(n[i]) - z; K.ekle(t, d, ist.current.win * 1000 / 2000, !w.dyn); ist.current.t = t }; w.onSample = al
    return () => { if (w.onSample === al) w.onSample = null }
  }, [w, probes])
  useEffect(() => {
    let id = 0, l = 0, lo = 0, eskiB = -1; const ciz = (now: number) => {
      id = requestAnimationFrame(ciz); const c = cv.current, K = kay.current, S = ist.current; if (!c || now - l < 32) return; const W = c.clientWidth, H = c.clientHeight, dpr = devicePixelRatio; if (W < 40 || H < 20) return
      const dun = getS().world, imza = (K?.n ?? 0) * 1e3 + S.win + (S.trig ? 0.5 : 0) + W * 7 + H + fare.current / 1e4 + S.probes.length * 13; if (imza === eskiB && !(dun && !S.dondu && !getS().paused)) return; eskiB = imza; l = now
      const bw = Math.round(W * dpr), bh = Math.round(H * dpr); if (c.width !== bw || c.height !== bh) { c.width = bw; c.height = bh }
      const x = c.getContext('2d')!, css = getComputedStyle(document.documentElement), cz = css.getPropertyValue('--cizgi'), sn = css.getPropertyValue('--sonuk'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H); x.font = '11px Consolas,monospace'
      const simdi = dun && !S.dondu ? dun.t : S.t, T = S.win * 1000; if (dun && !S.dondu) S.t = dun.t; let e = simdi; const n = K?.k ?? 0, M = K && K.n ? Array.from({ length: n }, (_, i) => K.olc(i, simdi - T, simdi)) : []
      const m0 = M[0]; if (K && S.trig && m0 && m0.max - m0.min > 0.15) { const k = K.kenar(0, (m0.max + m0.min) / 2, simdi - T * 1.5, simdi - T * 0.5); if (k === k) e = k + T * 0.5 }
      let hi = 5.5, dip = -0.5; for (const m of M) if (m) { hi = Math.max(hi, m.max * 1.1); dip = Math.min(dip, m.min * 1.1) } const X0 = 38, s = e - T, X = (t: number) => X0 + (W - X0) * (t - s) / T, Y = (v: number) => H - 4 - (v - dip) / (hi - dip) * (H - 8)
      x.strokeStyle = cz; x.fillStyle = sn; x.lineWidth = 1; x.beginPath(); for (let i = 0; i <= 10; i++) { const q = Math.round(X0 + (W - X0 - 1) * i / 10) + 0.5; x.moveTo(q, 0); x.lineTo(q, H) } const ad = [0.5, 1, 2, 5, 10, 20, 50, 100].find(q => (hi - dip) / q * 17 < H) ?? 200; for (let v = Math.ceil(dip / ad) * ad; v <= hi; v += ad) { const y = Math.round(Y(v)) + 0.5; x.moveTo(X0, y); x.lineTo(W, y); x.fillText(+v.toFixed(1) + 'V', 2, y + 4) } x.stroke()
      if (K && K.n) { const i0 = K.bul(s), i1 = K.bul(e), cok = i1 - i0 > (W - X0) * 1.5
        for (let k = 0; k < n; k++) { const p = S.probes[k]; if (!p) continue; x.strokeStyle = p.col; x.lineWidth = 1.7; x.lineJoin = 'round'; x.beginPath()
          if (!cok) { let ilk = true; for (let i = i0; i <= i1; i++) { const q = Math.max(X0, X(K.T(i))), y = Y(K.V(k, i)); if (ilk) { x.moveTo(q, y); ilk = false } else x.lineTo(q, y) } }
          else { let i = i0, on = Y(K.V(k, i0)); x.moveTo(X0, on); for (let px = X0; px < W && i <= i1; px++) { const t1 = s + T * (px + 1 - X0) / (W - X0); let a = on, b = on, v = on; while (i <= i1 && K.T(i) < t1) { v = Y(K.V(k, i)); if (v < a) a = v; if (v > b) b = v; i++ } if (b - a > 1) { x.lineTo(px + 0.5, a); x.lineTo(px + 0.5, b) } x.lineTo(px + 0.5, v); on = v } }
          const L = Y(K.V(k, i1)); x.lineTo(Math.min(W, X(Math.min(e, simdi))), L); x.stroke() }
        if (fare.current > X0) { const f = fare.current, t = s + (f - X0) / (W - X0) * T; x.strokeStyle = sn; x.lineWidth = 1; x.beginPath(); x.moveTo(f, 0); x.lineTo(f, H); x.stroke(); const sat = [`${fmtVal(+((t - s) / 1e6).toPrecision(3), 's')}`, ...S.probes.map((_, k) => { const i = K.bul(t), a = K.T(i), b = i < K.n - 1 ? K.T(i + 1) : a, v = b > a ? K.V(k, i) + (K.V(k, i + 1) - K.V(k, i)) * Math.min(1, (t - a) / (b - a)) : K.V(k, i); return v.toFixed(2) + ' V' })], g = 74, sol = f + g + 14 > W ? f - g - 8 : f + 8; x.fillStyle = css.getPropertyValue('--panel2'); x.fillRect(sol, 4, g, sat.length * 14 + 6); sat.forEach((q, i) => { x.fillStyle = i ? S.probes[i - 1]?.col ?? sn : sn; x.fillText(q, sol + 6, 17 + i * 14) }) }
      }
      if (now - lo > 250) { lo = now; setOlcum(M) }
    }; id = requestAnimationFrame(ciz); return () => cancelAnimationFrame(id)
  }, [])
  if (!probes.length) return <p className="bos">Ölçmek istediğin kabloya veya pine sağ tıkla; en çok 4 kanal eklenir.</p>
  return <div className="osilo"><div className="row"><select value={win} title="Ekrandaki süre" onChange={e => setWin(+e.target.value)}>{SURE.map(x => <option key={x} value={x}>{ms(x)}</option>)}</select><button className={'chip' + (trig ? ' on' : '')} title="İlk kanalın yükselen kenarında sabitler, dalga ekranda kaymaz" onClick={() => setTrig(!trig)}>Tetikleme</button><button className={'chip' + (dondu ? ' on' : '')} title="Ekranı dondurur, simülasyon sürer" onClick={() => setDondu(!dondu)}>Dondur</button>
    {probes.map((p, i) => { const m = olcum[i]; return <span key={p.net} className="kanal" title={m ? `En düşük ${m.min.toFixed(2)} V, en yüksek ${m.max.toFixed(2)} V, ortalama ${m.ort.toFixed(2)} V, etkin ${m.etkin.toFixed(2)} V` : ''}><i style={{ background: p.col }} />{p.name}{m && Number.isFinite(m.min) && <small>{m.min.toFixed(2)}…{m.max.toFixed(2)} V{m.f ? ` · ${fmtVal(+m.f.toPrecision(3), 'Hz')} · %${m.doluluk.toFixed(0)}` : ` · ort ${m.ort.toFixed(2)} V`}</small>}<button title="Kanalı kaldır" onClick={() => setS({ probes: probes.filter(x => x !== p) })}>×</button></span> })}</div><canvas ref={cv} onPointerMove={e => { fare.current = e.nativeEvent.offsetX }} onPointerLeave={() => { fare.current = -1 }} /></div>
}
