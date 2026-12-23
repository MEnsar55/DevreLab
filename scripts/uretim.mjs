// Üretim derlemesi: yeni dosyalar sunuluyor mu, köprü çalışıyor ve korunuyor mu, kart gerçek internete çıkıyor mu?
import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
const U = 'http://localhost:5181/', ok = (c, m) => { console.log((c ? '✓ ' : '✕ ') + m); if (!c) process.exitCode = 1 }
const ana = readFileSync('dist/index.html', 'utf8').match(/assets\/index-[\w-]+\.js/)[0]
ok((await (await fetch(U)).text()).includes(ana) && (await fetch(U + ana)).ok, 'son derleme sunuluyor: ' + ana)
const ag = (h, b) => fetch(U + '__ag', { method: 'POST', headers: h, body: JSON.stringify(b) })
ok((await ag({}, { url: 'https://example.com' })).status === 403, 'köprü başlıksız isteği reddediyor')
ok((await (await ag({ 'x-devrelab': '1' }, { url: 'http://127.0.0.1:5181/' })).json()).status === -1, 'köprü bu bilgisayara erişmiyor')
const b = await chromium.launch({ channel: 'chrome' }), p = await (await b.newContext({ locale: 'tr-TR', viewport: { width: 1500, height: 900 } })).newPage(), H = []; p.on('pageerror', e => H.push(e.message)); p.on('console', m => m.type() === 'error' && H.push(m.text()))
await p.goto(U); await p.locator('.orn button', { hasText: 'İnternetten Hava' }).click(); await p.waitForTimeout(1200)
await p.locator('.bottom .tabs button', { hasText: 'Ağ' }).click(); await p.getByText('Bilgisayarın interneti').click(); await p.locator('.btn.go').click()
await p.locator('.bottom .tabs button', { hasText: 'Seri monitör' }).click({ timeout: 5000 }).catch(() => { })
const s = await p.waitForFunction(() => document.querySelector('.seri pre')?.innerText.match(/Sicaklik: -?[\d.]+/)?.[0], null, { timeout: 25000 }).then(h => h.jsonValue(), () => '')
ok(!!s, 'kart gerçek internetten okudu: ' + s); ok(!H.length, 'tarayıcı hatası yok ' + H.join(' | ')); await b.close()
