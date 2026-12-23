// Uygulamayı gerçek tarayıcıda gezip ekran görüntüsü alır: node scripts/goz.mjs
import { chromium } from 'playwright-core'
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] }).catch(() => chromium.launch({ channel: 'msedge' }))
const hatalar = [], U = 'http://localhost:5199/'
const sayfa = async (ornek) => { const c = await b.newContext({ locale: 'tr-TR', viewport: { width: 1600, height: 950 } }), p = await c.newPage(); p.on('pageerror', e => hatalar.push(ornek + ': ' + e.message)); p.on('console', m => m.type() === 'error' && hatalar.push(ornek + ' konsol: ' + m.text().slice(0, 300))); await p.goto(U); await p.waitForFunction(() => window.devrelab?.getS().index.length > 0, null, { timeout: 20000 }); if (ornek) { await p.locator('.orn button').nth(ornek - 1).click(); await p.waitForTimeout(900) } return p }
const ss = (p, n) => p.screenshot({ path: `.shots/${n}.png` })
const isler = {
  async acilis() { const p = await sayfa(0); await p.waitForTimeout(400); await ss(p, '01-acilis') },
  async lcd() { const p = await sayfa(3); await ss(p, '02-lcd'); await p.keyboard.press('F5'); await p.waitForTimeout(1500); await ss(p, '03-lcd-sim'); await p.keyboard.press('F5'); await p.getByRole('tab', { name: 'Şema' }).click(); await p.waitForTimeout(400); await ss(p, '04-sema'); await p.getByRole('tab', { name: 'PCB' }).click(); await p.waitForTimeout(1200); await ss(p, '05-pcb') },
  async uc() { const p = await sayfa(3); await p.keyboard.press('F5'); await p.getByRole('tab', { name: '3B' }).click(); await p.waitForTimeout(2500); await ss(p, '06-3b'); await p.locator('.bar .seg button').nth(1).click(); await p.waitForTimeout(1500); await ss(p, '07-3b-pcb') },
  async deneyap() { const p = await sayfa(5); await p.waitForTimeout(700); await p.keyboard.press('F5'); await p.waitForTimeout(1800); await ss(p, '08-deneyap') },
  async trafik() { const p = await sayfa(2); await p.keyboard.press('F5'); await p.waitForTimeout(800); await ss(p, '09-trafik') },
}
const sec = process.argv.slice(2); await Promise.all(Object.entries(isler).filter(([k]) => !sec.length || sec.includes(k)).map(([k, f]) => f().catch(e => hatalar.push(k + ' ÇÖKTÜ ' + e.message.slice(0, 400)))))
console.log(hatalar.length ? [...new Set(hatalar)].join('\n') : 'tarayıcı hatası yok'); await b.close()
