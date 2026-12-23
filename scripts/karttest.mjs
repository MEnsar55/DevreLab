// Karta yükleme ve telefon erişiminin gerçek pencere testi. Derleyici yerine scripts/taklit-cli.rs kullanılır:
// rustc -O -o .shots/taklit/arduino-cli.exe scripts/taklit-cli.rs, npm run deneme-derle, node scripts/karttest.mjs
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import http from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
const exe = path.resolve(process.argv[2] ?? '.shots/deneme/devrelab-deneme.exe'), T = mkdtempSync(path.join(tmpdir(), 'dlk-')), durum = path.join(process.env.APPDATA, 'app.devrelab.deneme'), vardi = existsSync(durum), A = path.join(T, 'a')
const ok = (c, m) => { console.log((c ? '✓ ' : '✕ ') + m); if (!c) process.exitCode = 1 }, bekle = ms => new Promise(r => setTimeout(r, ms))
mkdirSync(A, { recursive: true }); copyFileSync('.shots/taklit/arduino-cli.exe', path.join(A, 'arduino-cli.exe')); for (const [p, m] of [['esp32', 'esp32'], ['STMicroelectronics', 'stm32']]) { const d = path.join(A, 'data/packages', p, 'hardware', m, '1.0.0'); mkdirSync(d, { recursive: true }); writeFileSync(path.join(d, 'boards.txt'), '') }
mkdirSync(durum, { recursive: true }); const ay = path.join(durum, 'arac.json'); writeFileSync(ay, JSON.stringify({ klasor: A, cipler: ['esp32'] }))
const s = spawn(exe, [], { env: { ...process.env, WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: '--remote-debugging-port=9381', WEBVIEW2_USER_DATA_FOLDER: path.join(T, 'veri') }, stdio: 'ignore' }); let b
const cagri = () => existsSync(path.join(A, 'cagri.txt')) ? readFileSync(path.join(A, 'cagri.txt'), 'utf8') : ''
const iste = (u, headers = {}, yol) => new Promise((r, x) => { const q = http.request({ host: u.hostname, port: u.port, path: yol ?? u.pathname + u.search, headers: { host: u.host, ...headers }, timeout: 5000 }, y => { let t = ''; y.on('data', d => t += d); y.on('end', () => r({ kod: y.statusCode, bas: y.headers, t })) }); q.on('error', x); q.end() })
try {
  for (let i = 0; i < 60 && !b; i++) b = await chromium.connectOverCDP('http://127.0.0.1:9381', { timeout: 3000 }).catch(() => bekle(150))
  let p; for (let i = 0; i < 50 && !p; i++) { p = b.contexts()[0].pages()[0]; if (!p) await bekle(100) } p.setDefaultTimeout(8000); const H = []; p.on('pageerror', e => H.push(e.message)); p.on('console', m => m.type() === 'error' && H.push(m.text()))
  await p.locator('dialog.acilis').waitFor(); await p.locator('.pks button').first().waitFor(); await p.keyboard.press('Escape')
  // panoya yazıp yapıştırmak, kullanıcının yaptığının aynısı
  const ac = async md => { await p.evaluate(m => { const d = new DataTransfer(); d.setData('text', m); document.activeElement?.blur(); window.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d })) }, md); await p.waitForTimeout(900) }
  const kart = (k, kod) => ac('# T\n```devre\nu = ' + k + '\n```\n```cpp\n' + kod + '\n```\n'), sonuc = async () => { await p.waitForFunction(() => document.querySelector('.ydurum.ok,.ydurum.no')); return p.locator('.ydurum').innerText() }, bas = ad => p.locator('.kartp').getByRole('button', { name: ad, exact: true }).click()
  await kart('esp32', '#include <DHT.h>\nDHT d(D4, DHT22);\nvoid setup() { d.begin(); }\nvoid loop() { }'); await p.locator('header').getByRole('button', { name: 'Karta yükle' }).click(); await p.locator('.kartp .kurulu').waitFor(); await p.screenshot({ path: '.shots/80-kart.png' })
  ok(await p.locator('.kartp').getByRole('button', { name: 'Karta yükle', exact: true }).isDisabled(), 'kart bağlı değilken yükleme düğmesi kapalı')
  await bas('Yalnız derle'); ok(/hatasız derlendi.*%21/s.test(await sonuc()), 'derleme: ' + (await sonuc())); const c1 = cagri(); ok(/lib\|install\|DHT sensor library/.test(c1) && /compile\|--fqbn\|esp32:esp32:esp32\|/.test(c1) && !/upload/.test(c1), 'eksik kütüphane kuruldu, kart yazılmadı'); ok(/DHT d\(4, DHT22\)/.test(readFileSync(path.join(A, 'taslak/taslak.ino'), 'utf8')), 'D4 pin adı gerçek numaraya çevrildi')
  await bas('Yalnız derle'); await sonuc(); ok(cagri().match(/lib\|install/g).length === 1, 'kurulu kütüphane yeniden indirilmiyor')
  await kart('esp32', 'void setup() {\n  ledcSetup(0, 5000, 8);\n}\nvoid loop() { }'); await bas('Yalnız derle'); await p.locator('.kartp .diag li').waitFor(); const h = await p.locator('.kartp .diag').innerText(); ok(/ledcSetup yeni ESP32/.test(h) && /ledcAttach/.test(h) && /satır 2/.test(h), 'hata Türkçe ve satırıyla: ' + h.replace(/\n+/g, ' | ')); await p.locator('.kartp .diag li').click(); await p.screenshot({ path: '.shots/81-karthata.png' })
  await kart('esp32', '// YAVAS\nvoid setup() { }\nvoid loop() { }'); await bas('Yalnız derle'); await p.waitForTimeout(700); const t = Date.now(); await bas('Durdur'); ok(/durduruldu/.test(await sonuc()) && Date.now() - t < 5000, `uzun iş durduruldu (${Date.now() - t} ms)`)
  await kart('stm32-bluepill', 'void setup() { }\nvoid loop() { }'); await bas('Karta yükle'); ok(/karta yüklendi/.test(await sonuc()) && /upload\|--fqbn\|STMicroelectronics:stm32:GenF1:pnum=BLUEPILL_F103C8,upload_method=OpenOCDSTLink\|--input-dir/.test(cagri()), 'ST-Link ile yükleme akışı')
  await kart('stm32-bluepill', '// KOPUK\nvoid setup() { }\nvoid loop() { }'); await bas('Karta yükle'); ok(/ST-Link bulunamadı/.test(await sonuc()), 'yükleme hatası açıklanıyor')
  await kart('pico', 'void setup() { }\nvoid loop() { }'); const m = await p.locator('.kartp').innerText(); ok(/275 MB/.test(m) && /boş/.test(m) && await p.locator('.kartp').getByRole('button', { name: 'Karta yükle', exact: true }).isDisabled(), 'kurulu olmayan derleyicinin boyutu yazıyor')
} catch (e) { ok(false, e.message.slice(0, 500)) }
try {
  const p = b.contexts()[0].pages()[0]
  // telefon
  await p.locator('.logo').click(); await p.locator('.orn button', { hasText: 'Telefondan' }).click(); await p.waitForTimeout(900); await p.keyboard.press('F5'); await p.waitForTimeout(1300)
  await p.locator('.bottom .tabs button', { hasText: 'Ağ' }).click(); await p.getByRole('button', { name: 'Telefonda aç' }).click(); await p.getByRole('button', { name: 'Telefona aç' }).click(); await p.locator('.telefon .qr').waitFor(); await p.waitForTimeout(3500); await p.screenshot({ path: '.shots/82-telefon.png' }); await p.locator('.telefon .qr').screenshot({ path: '.shots/83-qr.png' })
  const u = new URL(await p.locator('.telefon .adr').innerText()); writeFileSync('.shots/83-qr.txt', u.href); ok(/^(10|172|192)\./.test(u.hostname), 'ev ağı adresi: ' + u.hostname.replace(/\d+$/, 'x'))
  ok((await iste(u, {}, '/')).kod === 403, 'anahtarsız giriş reddedildi'); ok((await iste(u, {}, '/?anahtar=yanlis')).kod === 403, 'yanlış anahtar reddedildi'); const g = await iste(u), ce = g.bas['set-cookie']?.[0] ?? ''; ok(g.kod === 303 && /HttpOnly/.test(ce), 'QR adresi oturum açtı'); const cerez = { cookie: ce.split(';')[0] }, s1 = await iste(u, cerez, '/'); ok(s1.kod === 200 && /<html|<h1|<a/i.test(s1.t), 'kartın sayfası geldi'); ok((await iste(u, { ...cerez, origin: 'https://kotu.example' }, '/')).kod === 403 && (await iste(u, { ...cerez, host: 'kotu.example' }, '/')).kod === 403, 'başka sitelerden gelen istek reddedildi')
  const tel = await chromium.launch({ channel: 'chrome' }), q = await tel.newPage({ locale: 'tr-TR', viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true }); await q.goto(u.href); await q.locator('a,button').first().click(); await q.waitForTimeout(900); ok(/açık|yanıyor/i.test(await q.locator('body').innerText()) && !q.url().includes('anahtar'), 'telefon boyutlu tarayıcıdan lamba yakıldı'); await q.screenshot({ path: '.shots/84-telefon-sayfa.png' }); await tel.close()
  await p.getByRole('button', { name: 'Telefon erişimini kapat' }).click(); await p.waitForTimeout(500); ok(await iste(u, cerez, '/').then(r => r.kod === 403, () => true), 'kapatınca erişim bitti')
} catch (e) { ok(false, e.message.slice(0, 500)) } finally { s.kill(); await Promise.race([b?.close().catch(() => { }), bekle(2000)]); await bekle(1200); rmSync(ay, { force: true }); if (!vardi) rmSync(durum, { recursive: true, force: true }); try { rmSync(T, { recursive: true, force: true, maxRetries: 8, retryDelay: 300 }) } catch { console.log('test klasörü kaldı: ' + T) } process.exit() }
