// Kartın sayfası gerçek tarayıcıda: node scripts/tarayici.mjs [exe]
import { chromium } from 'playwright-core'
import { execFileSync, spawn } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import http from 'node:http'
import net from 'node:net'
import { networkInterfaces, tmpdir } from 'node:os'
import path from 'node:path'
const exe = path.resolve(process.argv[2] ?? '.shots/deneme/devrelab-deneme.exe'), T = mkdtempSync(path.join(tmpdir(), 'devrelab-tar-')), durum = path.join(process.env.APPDATA, process.env.KIMLIK ?? 'app.devrelab.deneme'), vardi = existsSync(durum)
const ok = (c, m) => { console.log((c ? '✓ ' : '✕ ') + m); if (!c) process.exitCode = 1 }, bekle = ms => new Promise(r => setTimeout(r, ms))
const s = spawn(exe, [path.resolve('tests/fan-paneli.md')], { env: { ...process.env, WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: '--remote-debugging-port=9379', WEBVIEW2_USER_DATA_FOLDER: path.join(T, 'veri') }, stdio: 'ignore' }); let b, c
const goster = k => console.log('  pencere ' + execFileSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', 'scripts/pencere-durum.ps1', '-Surec', s.pid, '-Komut', k], { encoding: 'utf8' }).trim())
const iste = (port, headers, method = 'GET', yol = '/durum') => new Promise((r, x) => { const q = http.request({ host: '127.0.0.1', port, path: yol, method, headers }, y => { let t = ''; y.on('data', d => t += d); y.on('end', () => r({ kod: y.statusCode, yer: y.headers.location, t })) }); q.on('error', x); q.end() })
try {
  for (let i = 0; i < 60 && !b; i++) b = await chromium.connectOverCDP('http://127.0.0.1:9379', { timeout: 3000 }).catch(() => bekle(150))
  let p; for (let i = 0; i < 50 && !p; i++) { p = b.contexts()[0].pages()[0]; if (!p) await bekle(100) } p.setDefaultTimeout(8000); const H = []; p.on('pageerror', e => H.push(e.message)); p.on('console', m => m.type() === 'error' && H.push(m.text()))
  await p.locator('[data-c=fan]').waitFor(); await p.waitForTimeout(800); await p.locator('.btn.go').click(); await p.waitForTimeout(1500)
  const seri = await p.locator('.seri pre').innerText(); ok(/Ev agindaki adres: http:\/\/192\.168\.1\.42/.test(seri) && /Panel adresi: http:\/\/192\.168\.4\.1/.test(seri), 'kart hem ev ağına bağlandı hem kendi ağını kurdu')
  // Testte kullanıcının tarayıcısı açılmasın: yalnız adres istenir
  await p.evaluate(() => { const I = window.__TAURI_INTERNALS__, e = I.invoke; I.invoke = (k, a, o) => e(k, k === 'tarayicida_ac' ? { ac: false } : a, o) })
  await p.locator('.bottom .tabs button', { hasText: 'Ağ' }).click(); await p.getByRole('button', { name: 'Tarayıcıda aç' }).click(); const U = (await p.getByText('Tarayıcıda açıldı').first().innerText()).match(/http\S+/)[0], port = +new URL(U).port; console.log('  ' + U)
  c = await chromium.launch({ channel: 'chrome' }); const q = await c.newPage({ locale: 'tr-TR', viewport: { width: 420, height: 760 } }); q.setDefaultTimeout(8000); const Q = []; q.on('pageerror', e => Q.push(e.message))
  await q.goto(U); const bagli = () => q.waitForFunction(() => document.querySelector('#baglanti')?.textContent === 'Bağlı', null, { timeout: 9000 }).then(() => true, () => false); ok(await bagli(), 'panel gerçek Chrome\'da açıldı ve bağlandı')
  const devir = async () => JSON.parse((await iste(port, { host: `kart.localhost:${port}` })).t).hiz
  // Test aracı bağlıyken pencere hep görünür sayılır; gerçek durumu ölçmek için bağlantı kesilir
  const sure = () => p.evaluate(() => +document.querySelector('header').innerText.match(/([\d.]+) sn/)[1])
  const bag = async () => { b = await chromium.connectOverCDP('http://127.0.0.1:9379'); p = b.contexts()[0].pages()[0]; p.setDefaultTimeout(8000); p.on('pageerror', e => H.push(e.message)) }
  const t1 = await sure(), r1 = Date.now(); await b.close(); goster(6); await bekle(2000)
  await q.getByRole('button', { name: 'Tam' }).click(); await bekle(1500); ok(await devir() === 100, 'küçültülmüşken tarayıcıdan fan %100 yapıldı'); ok(await bagli(), 'bağlantı kopmadı'); await bekle(4000)
  goster(9); await bag(); const t2 = await sure(), gecen = (Date.now() - r1) / 1000, oran = (t2 - t1) / gecen
  ok(oran > 0.75, `arkada simülasyon sürdü (${gecen.toFixed(1)} sn'de ${(t2 - t1).toFixed(1)} sn, ${oran.toFixed(2)}×)`)
  // Çizim döngüsü tamamen dursa da (gizli pencere) yedek zamanlayıcı simülasyonu sürdürmeli
  const a0 = await p.evaluate(() => { window.__raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; return 0 }); void a0; const y0 = await sure(), z0 = Date.now(); await bekle(4000); const y1 = await sure(), yo = (y1 - y0) / ((Date.now() - z0) / 1000); ok(yo > 0.75, `çizim durunca yedek zamanlayıcı sürdürdü (${yo.toFixed(2)}×)`); ok(await bagli() && await devir() === 100, 'o sırada kart yanıt veriyor')
  await p.evaluate(() => { window.requestAnimationFrame = window.__raf }); await p.keyboard.press('F5'); await p.waitForTimeout(300); await p.keyboard.press('F5'); await p.waitForTimeout(1500); await q.getByRole('button', { name: 'Tam' }).click(); await q.waitForTimeout(1000)
  await q.screenshot({ path: '.shots/41-tarayici.png' }); await p.screenshot({ path: '.shots/42-fan-uygulama.png' })
  const h = `kart.localhost:${port}`; ok((await iste(port, { host: 'kotu.example' })).kod === 403 && (await iste(port, { host: h, origin: 'https://kotu.example' }, 'POST', '/fan')).kod === 403, 'başka siteden gelen istek reddediliyor'); const y = await iste(port, { host: `localhost:${port}` }); ok(y.kod === 307 && y.yer === `http://${h}/durum`, 'localhost adresi doğru ada yönleniyor')
  const adresler = Object.values(networkInterfaces()).flat().filter(a => a.family === 'IPv4' && !a.internal).map(a => a.address), D = await Promise.all(adresler.map(a => new Promise(r => { const k = net.connect({ host: a, port, timeout: 2500 }); k.on('connect', () => { k.destroy(); r('AÇIK') }); k.on('error', () => r('kapalı')); k.on('timeout', () => { k.destroy(); r('kapalı') }) }))); ok(D.length > 0 && D.every(x => x === 'kapalı'), `ağdaki başka cihazlara kapalı (${D.length} ağ adresi denendi)`)
  await p.keyboard.press('F5'); await p.waitForTimeout(500); await q.goto(U); ok(await q.getByText('Simülasyon çalışmıyor').isVisible(), 'durunca anlaşılır sayfa'); await p.keyboard.press('F5'); ok(await bagli(), 'yeniden çalışınca sayfa kendiliğinden geldi')
  ok(!H.length && !Q.length, 'hata yok ' + [...H, ...Q].join(' | '))
} catch (e) { ok(false, e.message.slice(0, 500)) } finally { await c?.close(); s.kill(); await Promise.race([b?.close().catch(() => { }), bekle(2000)]); await bekle(1200); try { rmSync(T, { recursive: true, force: true, maxRetries: 8, retryDelay: 300 }) } catch { console.log('kaldı: ' + T) } if (!vardi) rmSync(durum, { recursive: true, force: true }); process.exit() }
