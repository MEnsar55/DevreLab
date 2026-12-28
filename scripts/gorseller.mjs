// README görsellerini çeker (docs/gorseller): node scripts/gorseller.mjs (vite 5199 açıkken)
import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] })
const ac = async (yerel, dosya) => {
  const p = await (await b.newContext({ locale: yerel, viewport: { width: 1440, height: 860 } })).newPage(); p.setDefaultTimeout(10000)
  await p.goto(process.env.URL_ ?? 'http://localhost:5199/'); await p.waitForFunction(() => window.devrelab?.getS().index.length > 0)
  await p.evaluate(m => window.devrelab.openDoc(m), readFileSync(`public/ornekler/${dosya}`, 'utf8')); await p.waitForTimeout(1200); return p
}
const cek = (p, ad) => p.screenshot({ path: `docs/gorseller/${ad}.png` }), alt = (p, k) => p.locator('.bottom .tabs button', { hasText: k }).first().click()
await Promise.all([
  (async () => { const p = await ac('tr-TR', '02-trafik.md'); await p.keyboard.press('F5'); await p.waitForTimeout(1500); await cek(p, 'devre')
    await p.getByRole('tab', { name: 'Breadboard' }).click(); await p.locator('.tadim li').first().waitFor(); await p.waitForTimeout(700); await cek(p, 'breadboard')
    await p.keyboard.press('F5'); await p.getByRole('tab', { name: 'PCB' }).click(); await p.waitForTimeout(3000); await cek(p, 'pcb')
    await p.getByRole('tab', { name: '3' }).click(); await p.waitForTimeout(3000); await cek(p, '3b') })(),
  (async () => { const p = await ac('tr-TR', '07-555.md'); const pin = (c, n) => p.locator(`[data-pin="${c}|${n}"]`).click({ button: 'right' })
    await pin('ic', 'OUT'); await pin('c1', '+'); await p.keyboard.press('F5'); await alt(p, 'Osiloskop'); const z = p.locator('.bottom select').first(); await z.selectOption({ index: await z.locator('option').count() - 1 }); const t = await p.locator('.bottom .tabs').boundingBox(); await p.mouse.move(600, t.y - 2); await p.mouse.down(); await p.mouse.move(600, t.y - 90, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(6500); await cek(p, 'osiloskop') })(),
  (async () => { const p = await ac('tr-TR', '18-mesafe-olcer.md'); await p.getByRole('tab', { name: 'Sistem' }).click(); await p.waitForFunction(() => /Çarpışma bulunmadı/.test(document.querySelector('.bar button.drc')?.textContent ?? '')); await p.keyboard.press('F5'); await p.waitForTimeout(1800); await cek(p, 'sistem'); await p.getByRole('button', { name: 'Dağıt', exact: true }).click(); await p.waitForTimeout(1500); await cek(p, 'dagit') })(),
  (async () => { const p = await ac('en-US', 'en/03-lcd.md'); await p.keyboard.press('F5'); await p.waitForTimeout(2500); await cek(p, 'english') })(),
])
await b.close()
