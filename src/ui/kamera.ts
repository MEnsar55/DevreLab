/** Kart üstü kameranın gördüğü: deneme görüntüsü, seçilen fotoğraf ya da bilgisayarın kamerası. Görüntü bilgisayardan çıkmaz */
import { create } from 'zustand'
import { sahne } from '../core/sim/kamera'
import { getS, toast, useS } from './store'
export type KamTip = 'sahne' | 'foto' | 'canli'
export const useKam = create<{ tip: KamTip; ad: string }>(() => ({ tip: 'sahne', ad: '' }))
let foto: ImageBitmap | null = null, video: HTMLVideoElement | null = null, akis: MediaStream | null = null, sira = 0
const kapat = () => { sira++; akis?.getTracks().forEach(t => t.stop()); akis = null; video = null }
/** Kamera çekilirse, başka program alırsa ya da hiç başlamazsa birkaç kez yeniden bağlanır */
const ac = async (kez = 0) => { kapat(); const n = sira, kopuk = () => { if (n !== sira) return; kapat(); if (kez < 3) { const m = sira; setTimeout(() => { if (m === sira && getS().running && useKam.getState().tip === 'canli') void ac(kez + 1) }, 400) } else { useKam.setState({ tip: 'sahne', ad: '' }); toast('Kamera bağlantısı kesildi. Başka bir program kullanıyor olabilir.', true) } }; try { const a = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 } }, audio: false }); if (n !== sira) return a.getTracks().forEach(t => t.stop()); akis = a; a.getVideoTracks()[0].onended = kopuk; const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.srcObject = a; await v.play(); if (n !== sira) return; video = v; setTimeout(() => { if (n === sira) kez = 0 }, 5000) } catch (e: any) { if (n !== sira) return; kapat(); useKam.setState({ tip: 'sahne', ad: '' }); toast(e?.name === 'NotAllowedError' ? 'Kamera izni verilmedi' : 'Bilgisayarda kullanılabilir kamera bulunamadı', true) } }
export async function kamSec(tip: KamTip, dosya?: File) {
  if (tip === 'foto') { if (!dosya) return; try { const b = await createImageBitmap(dosya); foto?.close(); foto = b } catch { return toast('Bu dosya görüntü olarak açılamadı', true) } }
  useKam.setState({ tip, ad: tip === 'foto' ? dosya!.name : '' }); kapat(); if (tip === 'canli' && getS().running) await ac()
}
// kamera ışığı yalnız simülasyon çalışırken yanar
useS.subscribe((s, o) => { if (s.running !== o.running && useKam.getState().tip === 'canli') { if (s.running) void ac(); else kapat() } })
let tuval: HTMLCanvasElement | null = null
/** İstenen boyutta kare; kaynak oranı farklıysa ortadan kırpılır */
export function kamKare(_kart: string, w: number, h: number, t: number): Uint8ClampedArray {
  const k = useKam.getState().tip, q = k === 'foto' ? foto : k === 'canli' ? video : null, W = q ? (q as any).videoWidth ?? (q as ImageBitmap).width : 0, H = q ? (q as any).videoHeight ?? (q as ImageBitmap).height : 0
  if (!q || !W || !H) { if (k !== 'canli') return sahne(w, h, t); const o = new Uint8ClampedArray(w * h * 4); for (let i = 3; i < o.length; i += 4) o[i] = 255; return o }
  tuval ??= document.createElement('canvas'); if (tuval.width !== w || tuval.height !== h) { tuval.width = w; tuval.height = h } const x = tuval.getContext('2d', { willReadFrequently: true })!, o = Math.max(w / W, h / H); x.drawImage(q, (w - W * o) / 2, (h - H * o) / 2, W * o, H * o); return x.getImageData(0, 0, w, h).data
}
