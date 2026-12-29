// Masaüstü uygulamasında gerçek telefon yolu: QR adresinden ev ağı üzerinden bağlan, Bluetooth ile kartı yönet. node scripts/telefon-masaustu.mjs [exe]
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
const exe = path.resolve(process.argv[2] ?? '.shots/deneme/devrelab-deneme.exe'), T = mkdtempSync(path.join(tmpdir(), 'devrelab-tel-')), durum = path.join(process.env.APPDATA, process.env.KIMLIK ?? 'app.devrelab.deneme'), vardi = existsSync(durum)
const ok = (c, m) => { console.log((c ? '✓ ' : '✕ ') + m); if (!c) process.exitCode = 1 }, bekle = ms => new Promise(r => setTimeout(r, ms))
const s = spawn(exe, [path.resolve('public/ornekler/19-bluetooth-fan.md')], { env: { ...process.env, WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: '--remote-debugging-port=9381', WEBVIEW2_USER_DATA_FOLDER: path.join(T, 'veri') }, stdio: 'ignore' }); let b, c
try {
  for (let i = 0; i < 60 && !b; i++) b = await chromium.connectOverCDP('http://127.0.0.1:9381', { timeout: 3000 }).catch(() => bekle(150))
  let p; for (let i = 0; i < 50 && !p; i++) { p = b.contexts()[0].pages()[0]; if (!p) await bekle(100) } p.setDefaultTimeout(8000); const H = []; p.on('pageerror', e => H.push(e.message))
  await p.locator('[data-c=f1]').waitFor().catch(async e => { await p.screenshot({ path: '.shots/108-acilmadi.png' }); throw e }); await p.waitForTimeout(800); await p.locator('.btn.go').click(); const P = p.locator('.telp'); await P.getByRole('button', { name: 'Telefonunda aç' }).click(); await p.getByRole('button', { name: 'Telefona aç' }).click(); const U = await p.locator('.telefon .adr').innerText(); ok(/^http:\/\/\d+\.\d+\.\d+\.\d+:\d+\/\?anahtar=\w+$/.test(U), 'QR adresi ev ağında')
  c = await chromium.launch({ channel: 'chrome' }); const t = await (await c.newContext({ viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true })).newPage(); t.setDefaultTimeout(8000); t.on('pageerror', e => H.push('telefon: ' + e.message))
  const yabanci = await (await c.newContext()).newPage(), r = await yabanci.goto(new URL('/telefon/durum', U).href); ok(r.status() === 403, 'QR kodu okutmayan giremiyor')
  await t.goto(U); ok(new URL(t.url()).pathname === '/telefon', 'telefon sayfası açıldı'); await t.getByRole('button', { name: 'Bağlan', exact: true }).tap(); await t.getByRole('button', { name: 'HIZLI' }).tap(); await t.getByText('Fan %100').waitFor(); ok(true, 'telefondan fan açıldı'); await t.waitForTimeout(3500); await t.getByRole('button', { name: 'DEVIR' }).tap(); const d = await t.getByText(/^\d+ dev\/dk$/).innerText(); ok(parseInt(d) > 1800, 'devir telefona geldi: ' + d)
  await t.screenshot({ path: '.shots/107-gercek-yol.png' }); await p.locator('.telefon button', { hasText: 'Telefon erişimini kapat' }).click(); await p.waitForTimeout(400); ok(await t.evaluate(() => fetch('/telefon/durum').then(r => !r.ok, () => true)), 'erişim kapatılınca telefon düşüyor'); ok(!H.length, 'hata yok ' + H.join(' | '))
} catch (e) { ok(false, e.message.slice(0, 500)) } finally { await c?.close(); s.kill(); await Promise.race([b?.close().catch(() => { }), bekle(2000)]); await bekle(1200); try { rmSync(T, { recursive: true, force: true, maxRetries: 8, retryDelay: 300 }) } catch { console.log('kaldı: ' + T) } if (!vardi) rmSync(durum, { recursive: true, force: true }); process.exit() }
