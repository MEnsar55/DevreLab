import { createRoot } from 'react-dom/client'
import { masaustu } from './ui/masaustu'
import { dilUygula, ilkDil } from './ui/dil/dil'
import './ui/stil.css'
// Dil, arayüz yüklenmeden önce hazır olmalı; sözlük inemezse Türkçe açılır
await dilUygula(ilkDil()).catch(() => dilUygula('tr'))
const [{ App }, { getS, kur, openDoc, start, useS }, { registry }, { dosyadanAc }] = await Promise.all([import('./ui/App'), import('./ui/store'), import('./core/registry'), import('./ui/dosya')])
function Kok() { const d = useS(s => s.dil); return <App key={d} /> }
createRoot(document.getElementById('kok')!).render(<Kok />)
if (import.meta.env.DEV) Object.assign(window, { devrelab: { getS, openDoc, kur, start, registry } })
if (import.meta.env.PROD && !masaustu && !location.hash.startsWith('#goruntu=') && 'serviceWorker' in navigator) {
  // 3B, PCB ve dil bölümleri de ilk boş anda önbelleğe alınır, böylece internetsiz açılır
  void navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then(() => setTimeout(() => { void import('./ui/three/View3D'); void import('./ui/three/SistemView'); void import('./ui/three/isci').then(m => m.isit()); void import('jszip'); void import('./core/en.txt?raw') }, 4000)).catch(() => { })
}
void masaustu?.dinle(dosyadanAc)
if (location.hash.startsWith('#goruntu=')) void import('./ui/goruntu').then(m => m.goruntuCek())
const lq = (window as any).launchQueue
lq?.setConsumer(async (p: any) => { const f = p.files?.[0]; if (f) openDoc(await (await f.getFile()).text(), f.name) })
