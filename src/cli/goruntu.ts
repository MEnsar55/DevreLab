import { createServer } from 'node:http'
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
const TUR: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.md': 'text/markdown', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/json' }
const tarayici = () => { const P = process.env, a = [P.DEVRELAB_TARAYICI, ...[P.ProgramFiles, P['ProgramFiles(x86)'], P.LOCALAPPDATA].filter(Boolean).flatMap(k => [path.join(k!, 'Google/Chrome/Application/chrome.exe'), path.join(k!, 'Microsoft/Edge/Application/msedge.exe')]), '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge']; return a.find(x => x && existsSync(x)) }
/** Derlenmiş arayüzü yalnız bu bilgisayara açık geçici bir sunucudan başsız tarayıcıda açar, resmini alır */
export async function goruntu(ev: string, proje: string, gorunum: string, cikti: string, en: boolean, sec: { boyut?: [number, number]; aci?: string } = {}) {
  const G: Record<string, string> = { devre: 'devre', circuit: 'devre', sema: 'sema', schematic: 'sema', tahta: 'tahta', breadboard: 'tahta', pcb: 'pcb', '3b': '3b', '3d': '3b', sistem: 'sistem', system: 'sistem' }; if (!G[gorunum]) throw Error(`"${gorunum}" görünümü yok. Görünümler: devre, sema, tahta, pcb, 3b, sistem`)
  const kok = ['../dist', 'arayuz'].map(x => path.join(ev, x)).find(x => existsSync(path.join(x, 'index.html'))); if (!kok) throw Error('Arayüz derlemesi bulunamadı; önce "npm run build" çalıştır.')
  const t = tarayici(); if (!t) throw Error('Görüntü için Chrome ya da Edge gerekli; bulunamadı. Yerini DEVRELAB_TARAYICI değişkenine yazabilirsin.')
  const klasor = path.dirname(path.resolve(proje)), profil = mkdtempSync(path.join(tmpdir(), 'devrelab-')); let bitti: (e?: Error) => void; const son = new Promise<void>((ok, red) => { bitti = e => e ? red(e) : ok() })
  const s = createServer((q, r) => {
    const u = new URL(q.url!, 'http://x'), y = decodeURIComponent(u.pathname); if (y === '/__proje') { r.setHeader('content-type', 'text/plain; charset=utf-8'); return void r.end(readFileSync(proje)) }
    if (y === '/__resim' && q.method === 'POST') { const p: Buffer[] = []; q.on('data', d => p.push(d)); q.on('end', () => { const b = Buffer.concat(p); r.end(); if (u.searchParams.get('hata')) return bitti(Error(b.toString('utf8'))); writeFileSync(cikti, b); bitti() }); return }
    const dis = y.startsWith('/__dosya/'), k = dis ? klasor : kok, f = path.join(k, dis ? y.slice(9) : y === '/' ? 'index.html' : y); if (!path.resolve(f).startsWith(path.resolve(k) + path.sep) || !existsSync(f) || (dis && !/\.(stl|glb|step|stp)$/i.test(f))) { r.statusCode = 404; return void r.end() } r.setHeader('content-type', TUR[path.extname(f)] ?? 'application/octet-stream'); r.end(readFileSync(f))
  }); await new Promise<void>(ok => s.listen(0, '127.0.0.1', ok))
  const port = (s.address() as any).port, c = spawn(t, ['--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--enable-unsafe-swiftshader', `--window-size=${sec.boyut ? sec.boyut.map(v => v + 200).join() : '1600,1000'}`, `--user-data-dir=${profil}`, `http://127.0.0.1:${port}/#goruntu=${G[gorunum]}${en ? '&en' : ''}${sec.boyut ? '&boyut=' + sec.boyut.join('x') : ''}${sec.aci ? '&aci=' + sec.aci : ''}`], { stdio: 'ignore' }), z = setTimeout(() => bitti(Error('Görüntü 60 saniyede alınamadı.')), 60000); c.on('error', e => bitti(e))
  try { await son } finally { clearTimeout(z); c.kill(); s.close(); s.closeAllConnections(); await new Promise(ok => setTimeout(ok, 400)); try { rmSync(profil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }) } catch { /* tarayıcı dosyayı bırakmadıysa geçici klasörde kalır */ } }
}
void readdirSync
