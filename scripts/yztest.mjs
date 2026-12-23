// Yapay zekâ ile devre üretme testi. Gerçek sağlayıcı yerine bu bilgisayardaki sahte sunucu yanıt verir; anahtar ve internet gerekmez.
// Tarayıcı: node scripts/yztest.mjs (vite 5199 açıkken) · Masaüstü: npm run deneme-derle, sonra node scripts/yztest.mjs masaustu
import { chromium } from 'playwright-core'
import http from 'node:http'
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import path from 'node:path'
import { tmpdir } from 'node:os'
const T3 = '```', dosya = (ad, devre, senaryo = 'bekle 200ms\nkontrol led1 yanıyor') => `# ${ad}\n\nDeneme çalışması.\n\n${T3}devre\n${devre}\n${T3}\n\n${T3}cpp\nvoid setup() { pinMode(2, OUTPUT); digitalWrite(2, HIGH); }\nvoid loop() { delay(10); }\n${T3}\n\n${T3}senaryo\n${senaryo}\n${T3}\n`
const IYI = 'uno = arduino-uno\nr1 = direnc 220 # akımı sınırlar\nled1 = led mavi\nuno.2 > r1 > led1 > uno.GND', gelen = []
const yanit = (son, tur) => {
  if (/ESP32/.test(son)) return dosya('ESP deneme', 'esp = esp32-devkit\nr1 = direnc 220\nled1 = led mavi\nesp.D2 > r1 > led1 > esp.GND')
  if (/hatalı/.test(son)) return dosya('Hatalı', 'uno = arduino-uno\nr1 = direncc 220\nled1 = led mavi\nuno.2 > r1 > led1 > uno.GND')
  if (/buzzer/i.test(son)) return `Tabii, ekledim!\n\n${T3}md\n${dosya('Mavi LED ve buzzer', IYI + '\nbz = buzzer\nuno.5 > bz > uno.GND').trimEnd()}\n${T3}\n\nBaşka isteğin var mı?`
  if (/sohbet/.test(son)) return 'Merhaba! Hangi kartı kullanıyorsun?'
  return dosya(tur > 2 ? 'Düzeltilmiş' : 'Mavi LED', IYI)
}
const sunucu = http.createServer((q, r) => {
  r.setHeader('access-control-allow-origin', '*'); r.setHeader('access-control-allow-headers', '*'); if (q.method === 'OPTIONS') return r.end()
  const yol = q.url.replace(/^\/v1/, '')
  if (q.headers.authorization !== 'Bearer dogru-anahtar') { r.statusCode = 401; return r.end('{"error":{"message":"Incorrect API key provided"}}') }
  if (yol === '/models') return r.end(JSON.stringify({ data: [{ id: 'deneme-model' }, { id: 'text-embedding-1' }] }))
  let b = ''; q.on('data', d => b += d); q.on('end', async () => {
    const j = JSON.parse(b); gelen.push(j); const son = j.messages.filter(m => m.role === 'user').at(-1).content; r.setHeader('content-type', 'text/event-stream')
    if (/yavaş/.test(son)) { r.write('data: {"choices":[{"delta":{"content":"# Yavaş\\n"}}]}\n\n'); q.socket.on('close', () => gelen.push('KAPANDI')); return }
    const B = Buffer.from([...yanit(son, j.messages.length)].reduce((L, c, i) => { if (i % 9 === 0) L.push(''); L[L.length - 1] += c; return L }, []).map(c => `data: ${JSON.stringify({ choices: [{ delta: { content: c } }] })}\n\n`).join('') + 'data: {"choices":[{"delta":{},"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n')
    for (let i = 0; i < B.length; i += 997) { r.write(B.subarray(i, i + 997)); await new Promise(k => setTimeout(k, 1)) } r.end() // çok baytlı harfler paket sınırında bölünür
  })
})
await new Promise(r => sunucu.listen(0, '127.0.0.1', r)); const adres = `http://127.0.0.1:${sunucu.address().port}/v1`
let kotu = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✕ ') + m); if (!c) kotu++ }, bekle = ms => new Promise(r => setTimeout(r, ms)), H = []
const masa = process.argv[2] === 'masaustu'; let b, p, s, T
if (masa) {
  T = mkdtempSync(path.join(tmpdir(), 'devrelab-yz-')); s = spawn(path.resolve('.shots/deneme/devrelab-deneme.exe'), [], { stdio: 'ignore', env: { ...process.env, WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: '--remote-debugging-port=9379', WEBVIEW2_USER_DATA_FOLDER: path.join(T, 'veri') } })
  for (let i = 0; i < 60 && !b; i++) b = await chromium.connectOverCDP('http://127.0.0.1:9379', { timeout: 3000 }).catch(() => bekle(150)); for (let i = 0; i < 50 && !p; i++) { p = b.contexts()[0].pages()[0]; if (!p) await bekle(100) }
} else { b = await chromium.launch({ channel: 'chrome' }); p = await (await b.newContext({ locale: 'tr-TR', viewport: { width: 1440, height: 900 } })).newPage(); await p.goto(process.env.URL_ ?? 'http://localhost:5199/') }
const durumK = path.join(process.env.APPDATA ?? '', 'app.devrelab.deneme'), vardi = existsSync(durumK)
try {
  p.setDefaultTimeout(9000); p.on('pageerror', e => H.push(e.message)); p.on('console', m => m.type() === 'error' && !/401/.test(m.text()) && H.push(m.text()))
  const hazir = () => p.waitForFunction(() => document.querySelector('.acilis .orn button') || document.querySelector('.parca')), oku = async () => { await bekle(450); return p.evaluate(() => { const m = localStorage.getItem('devrelab:doc') ?? '', b = m.match(/^```devre\n([\s\S]*?)^```/m)?.[1] ?? ''; return { m, baslik: m.match(/^# (.*)/)?.[1], ac: m.split('\n\n')[1], devre: b, n: new Set([...document.querySelectorAll('.ws [data-c]')].map(e => e.dataset.c)).size, yer: m.match(/^r1 -?\d+,-?\d+.*$/m)?.[0], paket: Object.keys(localStorage).filter(k => k.startsWith('devrelab:paket:')).join() } }) }
  await hazir(); await bekle(600)
  if (masa && await p.evaluate(() => document.documentElement.lang) === 'en') await p.getByRole('button', { name: 'Türkçe' }).click()
  await p.getByRole('button', { name: 'Yapay zekâ ile yap' }).first().click(); const D = p.locator('.yzp'); await D.waitFor()
  await p.screenshot({ path: `.shots/yz-1-baglan${masa ? '-m' : ''}.png` })
  await D.getByLabel('Sağlayıcı').selectOption('ozel'); await D.getByLabel('Sunucu adresi').fill(adres); await D.locator('input[type=password]').fill('yanlis'); await D.getByRole('button', { name: 'Bağlan', exact: true }).click()
  ok(await D.getByText('Anahtar kabul edilmedi').waitFor().then(() => true, () => false), 'yanlış anahtar anlaşılır hata veriyor')
  await D.locator('input[type=password]').fill('dogru-anahtar'); await D.getByRole('button', { name: 'Bağlan', exact: true }).click(); await D.locator('textarea').waitFor()
  ok(await D.getByLabel('Model').inputValue() === 'deneme-model' && !(await D.innerText()).includes('embedding'), 'bağlandı, model listesi geldi')
  const iste = async (m, son = '.ydurum') => { await D.locator('textarea').fill(m); await p.keyboard.press('Control+Enter'); if (son) await D.locator(son).waitFor() }
  await iste('Mavi LED yak'); await p.screenshot({ path: `.shots/yz-2-sonuc${masa ? '-m' : ''}.png` })
  ok(/senaryosu da geçti/.test(await D.innerText()) && (q => q.baslik === 'Mavi LED' && q.n === 3 && q.devre.includes('# akımı sınırlar'))(await oku()), 'devre doğrudan uygulandı, Türkçe harfler ve yorum sağlam')
  ok(gelen[0].messages[0].content.includes('Yanıt biçimi') && gelen[0].messages[0].content.includes('esp32-devkit'), 'rehber gönderildi, kurulu olmayan kartlar da içinde')
  await D.getByRole('button', { name: 'Göster ve çalıştır' }).click(); await p.waitForTimeout(500); ok(await p.getByRole('button', { name: 'Durdur', exact: true }).isVisible() && !await D.count() && (masa || await p.evaluate(() => window.devrelab.getS().world.views.get('led1').on > 0.3)), 'göster ve çalıştır: simülasyon başladı' + (masa ? '' : ', LED yandı')); await p.keyboard.press('F5')
  // açık devreyi değiştirme: yerler ve belge korunur, sohbet sözleri ayıklanır
  const no = () => masa ? 0 : p.evaluate(() => window.devrelab.getS().doc.no), no0 = await no(), once = await oku()
  const ac = async () => { await p.getByText('Yapay zekâ', { exact: true }).click(); await p.getByRole('button', { name: 'Yapay zekâ ile yap…' }).click(); await D.locator('textarea').waitFor() }
  await ac(); await iste('Bir buzzer ekle'); const sonra = await oku()
  ok(sonra.n === 4 && await no() === no0 && once.yer && sonra.yer === once.yer && sonra.ac === 'Deneme çalışması.', 'açık devre değişti; parça yerleri ve dosya bağı korundu'); ok(gelen.at(-1).messages.at(-1).content.includes('uno.2 > r1') && !gelen.at(-1).messages.at(-1).content.includes('yerlesim'), 'açık proje koordinatsız gönderildi')
  await D.getByRole('button', { name: 'Geri al' }).click(); ok((await oku()).n === 3, 'geri al tek tıkla eski devreye döndü')
  // hatalı devre kendiliğinden düzeltilir
  await D.getByLabel('Yeni devre yap').check(); const n0 = gelen.length; await iste('hatalı devre ver'); ok((await oku()).baslik === 'Düzeltilmiş' && gelen.length === n0 + 2 && /direncc/.test(gelen.at(-1).messages.at(-1).content) && /1 kez düzeltildi/.test(await D.innerText()), 'hata yapay zekâya bildirildi ve düzeltildi')
  await D.getByRole('button', { name: 'Geri al' }).click(); ok((await oku()).baslik === 'Mavi LED', 'düzeltmeli sonuç da tek tıkla geri alındı')
  await D.getByLabel('Hataları kendisi düzeltsin').uncheck(); await iste('hatalı devre ver'); ok(/sorun kaldı/.test(await D.innerText()) && gelen.length === n0 + 3, 'düzeltme kapalıyken tek istek gitti, kalan sorun gösterildi'); await D.getByLabel('Hataları kendisi düzeltsin').check()
  await iste('ESP32 ile LED', '.ydurum.ok'); ok(/esp/.test((await oku()).paket), 'gereken kart paketi kendiliğinden kuruldu')
  const b0 = (await oku()).baslik; await iste('sohbet et', '.ydurum.no'); ok(/Yanıtta devre bulunamadı/.test(await D.innerText()) && (await oku()).baslik === b0, 'devresiz yanıt açık projeyi bozmadı')
  await D.locator('textarea').fill('yavaş yanıt'); await p.keyboard.press('Control+Enter'); await D.getByText('Yazıyor').waitFor(); await D.getByRole('button', { name: 'Durdur' }).click(); await bekle(700); ok(gelen.at(-1) === 'KAPANDI' && await D.getByRole('button', { name: 'Devreyi yap' }).isVisible() && !await D.locator('.ydurum').count(), 'durdurunca bağlantı kesildi')
  const saklanan = await p.evaluate(() => JSON.stringify({ ...localStorage })); ok(!saklanan.includes('dogru-anahtar'), 'anahtar kalıcı tarayıcı deposuna ya da projeye yazılmadı')
  if (masa) { const k = await p.evaluate(async () => { const I = window.__TAURI_INTERNALS__.invoke; return [JSON.stringify(await I('yz_durum')), await I('yz_anahtar', { id: 'ozel', anahtar: 'x', adres: 'http://example.com' }).then(() => 'kabul', e => String(e))] }); ok(!k[0].includes('dogru-anahtar') && k[0].includes('ozel'), 'anahtar arayüze geri verilmiyor'); ok(/https/.test(k[1]), 'internetteki şifresiz adres reddedildi'); await p.reload(); await hazir(); await ac(); ok(await D.getByLabel('Model').inputValue() === 'deneme-model', 'yeniden açınca bağlantı hatırlandı') }
  await D.getByRole('button', { name: 'Anahtarı sil' }).click(); await D.getByLabel('Sunucu adresi').waitFor(); ok(masa ? await p.evaluate(async () => (await window.__TAURI_INTERNALS__.invoke('yz_durum')).length) === 0 : await p.evaluate(() => sessionStorage.length === 0 || !JSON.stringify({ ...sessionStorage }).includes('anahtar')), 'anahtar silindi')
  // yanıt dosyası bırakma ve panodan yapıştırma (API olmadan)
  await p.keyboard.press('Escape'); await p.evaluate(t => { const d = new DataTransfer(); d.items.add(new File([t], 'yanit.md')); window.dispatchEvent(new DragEvent('drop', { dataTransfer: d, bubbles: true, cancelable: true })) }, yanit('buzzer', 1)); await p.waitForTimeout(500); ok((q => q.baslik === 'Mavi LED ve buzzer' && q.n === 4)(await oku()), 'sohbetten kaydedilmiş .md dosyası bırakınca ayıklanıp açıldı')
  ok(!H.length, 'konsol hatası yok ' + H.slice(0, 3).join(' | '))
} catch (e) { ok(false, e.message.slice(0, 600)); await p?.screenshot({ path: '.shots/yz-hata.png' }).catch(() => { }) }
if (masa) { await p?.evaluate(() => window.__TAURI_INTERNALS__.invoke('yz_anahtar', { id: 'ozel', anahtar: '', adres: '' })).catch(() => { }); s.kill(); await Promise.race([b?.close().catch(() => { }), bekle(2000)]); await bekle(1200); try { rmSync(T, { recursive: true, force: true, maxRetries: 8, retryDelay: 300 }); if (!vardi) rmSync(durumK, { recursive: true, force: true }) } catch { console.log('test klasörü kaldı: ' + T) } } else await b.close()
sunucu.closeAllConnections(); sunucu.close(); process.exit(kotu ? 1 : 0)
