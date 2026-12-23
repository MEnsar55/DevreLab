// Üretim derlemesi internetsiz açılıyor mu?
import { chromium } from 'playwright-core'
const b = await chromium.launch({ channel: 'chrome' }), c = await b.newContext({ locale: 'tr-TR', viewport: { width: 1400, height: 850 } }), p = await c.newPage(), h = []; p.on('pageerror', e => h.push(e.message))
await p.goto('http://localhost:5181/'); await p.locator('.orn button').first().click(); await p.waitForTimeout(6500); await p.reload(); await p.waitForTimeout(1500)
await c.setOffline(true); await p.reload(); await p.waitForTimeout(1200); await p.getByRole('tab', { name: '3B' }).click(); await p.waitForTimeout(1500); await p.keyboard.press('F5'); await p.waitForTimeout(700)
console.log('internetsiz:', await p.title(), '| 3B tuval', await p.locator('.v3 canvas').count(), '| çalışıyor', await p.locator('.btn.stop').count(), '| hata', h.length ? h : 'yok'); await b.close()
