import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { kur } from './util'
import { parseCircuit, parseDoc, writeDoc } from '../src/core/dsl'
import { dosyaCoz, yanitCoz } from '../src/core/yanit'
import { govde, hataMetni, modeller, SAGLAYICILAR, satir } from '../src/core/yzapi'
import { runSenaryo } from '../src/core/senaryo'
beforeAll(kur)
const D = 'uno = arduino-uno\nr1 = direnc 220\nled1 = led kirmizi\n\nuno.13 > r1 > led1 > uno.GND', C = 'void setup() {\n  pinMode(13, OUTPUT);\n}\nvoid loop() {\n  digitalWrite(13, HIGH);\n}', S = 'bekle 100ms\nkontrol led1 yanıyor'
const DOSYA = `# Yanan LED\n\nKısa açıklama.\n\n\`\`\`devre\n${D}\n\`\`\`\n\n\`\`\`cpp\n${C}\n\`\`\`\n\n\`\`\`senaryo\n${S}\n\`\`\`\n`
const cit = (n: number, l: string, b: string) => '`'.repeat(n) + l + '\n' + b + '\n' + '`'.repeat(n)
describe('yapay zekâ yanıtını ayıklama', () => {
  const V: Record<string, string> = {
    'kurala uygun dosya': DOSYA,
    'selamlama ve kapanış sözü': `Harika bir fikir! İşte devren:\n\n${DOSYA}\nBaşka bir şey istersen söyle!`,
    'dört tırnaklı md çerçevesi': `İşte:\n\n${cit(4, 'md', DOSYA)}\n\nUmarım işine yarar.`,
    'üç tırnaklı md çerçevesi (iç içe)': `İşte:\n\n${cit(3, 'markdown', DOSYA.trimEnd())}\n\n**Nasıl çalışır?** Pin 13 yanar.`,
    'dalgalı çizgili çerçeve': `~~~md\n${DOSYA}~~~\nBitti.`,
    'düşünme metni': `<think>Önce \`\`\`devre\nyanlis = led\n\`\`\` diye düşündüm</think>\n${DOSYA}`,
    'Windows satır sonu ve görünmez boşluk': '\uFEFF' + DOSYA.replace(/\n/g, '\r\n').replace('uno.13 >', 'uno.13\u00a0>'),
    'listede girintili bloklar': DOSYA.replace(/^(?=```)/gm, '   '),
    'son blok kapanmamış': DOSYA.trimEnd().replace(/```$/, ''),
    'ara blok kapanmamış': DOSYA.replace(`${D}\n\`\`\`\n`, `${D}\n`),
    'ilgisiz bloklar': DOSYA + '\n```bash\narduino-cli upload\n```\n\n```json\n{"a": 1}\n```\n',
    'büyük harfli blok adı': DOSYA.replace('```devre', '```Devre'),
    'HTML yorumu': DOSYA.replace('Kısa açıklama.', 'Kısa açıklama. <!-- not -->'),
  }
  for (const [ad, y] of Object.entries(V)) it(ad, () => {
    const m = yanitCoz(y)!, { doc, diags } = parseDoc(m); expect(diags).toEqual([]); expect([doc.baslik, doc.aciklama, doc.devre, doc.kod, doc.senaryo]).toEqual(['Yanan LED', 'Kısa açıklama.', D, { '': C }, S])
    const c = parseCircuit(doc.devre); expect(c.diags).toEqual([]); expect(runSenaryo(c, doc.kod, doc.senaryo).ok).toBe(true); expect(yanitCoz(m)).toBe(m)
  })
  it('adsız bloklar ve başlıksız yanıt', () => { const d = parseDoc(yanitCoz(`Devre:\n${cit(3, '', D)}\nKod:\n${cit(3, '', C)}`)!).doc; expect([d.devre, d.kod['']]).toEqual([D, C]); expect(d.baslik).toBe('Yapay zekâ devresi') })
  it('yalnız devre satırları', () => expect(parseDoc(yanitCoz(D)!).doc.devre).toBe(D))
  it('devre yoksa null', () => { for (const s of ['', 'Merhaba, hangi kartı kullanıyorsun?', '# Başlık\n\nmetin', cit(3, 'cpp', C), '5 > 3 olduğu için']) expect(yanitCoz(s), s).toBeNull() })
  it('devre içindeki yorumlar korunur ve çalışır', () => { const y = DOSYA.replace(D, '# LED tarafı\n' + D.replace('r1 = direnc 220', 'r1 = direnc 220 # akımı sınırlar').replace('led kirmizi', 'led kirmizi // gösterge')).replace(S, '# deneme\n' + S.replace('100ms', '100ms # bekle')), d = parseDoc(yanitCoz(y)!).doc, c = parseCircuit(d.devre); expect(d.devre).toContain('# akımı sınırlar'); expect(c.diags).toEqual([]); expect(c.comps.length).toBe(3); expect(runSenaryo(c, d.kod, d.senaryo).ok).toBe(true) })
  it('düzgün dosyaya dokunmaz; kaydedilmiş sohbet yanıtını ayıklar', () => { const n = DOSYA + '\n## Notlarım\n\nBunu silme.\n'; expect(dosyaCoz(n)).toBe(n); expect(parseDoc(dosyaCoz('İşte devren:\n\n' + DOSYA)).doc.aciklama).toBe('Kısa açıklama.'); expect(dosyaCoz('boş')).toBe('boş') })
  it('birden çok kart ve özel parça', () => { const m = `# İki\n\n\`\`\`parca\nid: x\nust: VCC GND\n\`\`\`\n\n\`\`\`devre\na = arduino-uno\nb = arduino-nano\na.GND > b.GND\n\`\`\`\n\n\`\`\`cpp a\n${C}\n\`\`\`\n\n\`\`\`cpp b\n${C}\n\`\`\`\n`, d = parseDoc(yanitCoz('Tamam!\n' + m)!).doc; expect(Object.keys(d.kod)).toEqual(['a', 'b']); expect(d.kartlar.length).toBe(1) })
  it('bütün örnekler ayıklayıcıdan aynen geçer', () => { for (const f of ['01-led', '02-trafik', '09-ozel-kart', '10-raspberry-pi', '12-web-lamba']) for (const y of ['', 'en/']) { const s = readFileSync(`public/ornekler/${y}${f}.md`, 'utf8'), a = parseDoc(s).doc, b = parseDoc(yanitCoz('Buyur:\n\n' + cit(4, 'md', writeDoc(a)))!).doc; for (const k of ['devre', 'kod', 'senaryo', 'kartlar', 'baslik'] as const) expect(b[k], f + k).toEqual(a[k]) } })
})
describe('sağlayıcı protokolü', () => {
  const oku = (L: string[]) => L.map(satir).reduce((a, p) => ({ metin: a.metin + (p.metin ?? ''), son: p.son ?? a.son, hata: p.hata ?? a.hata }), { metin: '', son: undefined as any, hata: undefined as any })
  it('OpenAI biçimli akış', () => expect(oku([': OPENROUTER PROCESSING', 'data: {"choices":[{"delta":{"role":"assistant","content":""}}]}', 'data: {"choices":[{"delta":{"content":"# Ş"}}]}', 'data: {"choices":[{"delta":{"content":"ey\\n"},"finish_reason":"stop"}]}', 'data: {"choices":[],"usage":{}}', 'data: [DONE]'])).toEqual({ metin: '# Şey\n', son: 'tamam', hata: undefined }))
  it('Claude akışı: düşünme metni karışmaz', () => expect(oku(['event: message_start', 'data: {"type":"message_start","message":{}}', 'data: {"type":"content_block_delta","index":0,"delta":{"type":"thinking_delta","thinking":"hmm"}}', 'data: {"type":"content_block_delta","index":1,"delta":{"type":"text_delta","text":"# A"}}', 'data: {"type":"message_delta","delta":{"stop_reason":"max_tokens"}}', 'data: {"type":"message_stop"}'])).toEqual({ metin: '# A', son: 'uzun', hata: undefined }))
  it('akış yerine tek JSON, akış içinde hata, ret', () => { expect(satir('{"choices":[{"message":{"content":"x"},"finish_reason":"length"}]}')).toEqual({ metin: 'x', son: 'uzun' }); expect(satir('data: {"type":"error","error":{"type":"overloaded_error","message":"Overloaded"}}').hata).toBe('Overloaded'); expect(satir('data: {"type":"message_delta","delta":{"stop_reason":"refusal"}}').son).toBe('red') })
  it('istek gövdeleri', () => { const M = [{ role: 'user' as const, content: 'led' }]; const c = JSON.parse(govde('claude', 'm', 'S', M)), o = JSON.parse(govde('gemini', 'm', 'S', M)); expect(c.system[0]).toEqual({ type: 'text', text: 'S', cache_control: { type: 'ephemeral' } }); expect(c.messages).toEqual(M); expect(c.max_tokens).toBeGreaterThan(8000); expect(o.messages[0]).toEqual({ role: 'system', content: 'S' }); expect(o.stream && c.stream).toBe(true) })
  it('model listesi ve öneri', () => {
    expect(modeller('{"data":[{"id":"models/gemini-2.5-flash"},{"id":"gemini-embedding-001"},{"id":"gemini-3.8-flash"},{"id":"gemini-3.8-flash-lite"},{"id":"gemini-3.8-flash-image"}]}')).toEqual(['gemini-2.5-flash', 'gemini-3.8-flash', 'gemini-3.8-flash-lite'])
    const o = (id: string, m: string[]) => SAGLAYICILAR.find(s => s.id === id)!.oneri!(m); expect(o('gemini', ['gemini-2.5-flash', 'gemini-3.10-flash', 'gemini-3.8-flash'])).toBe('gemini-3.10-flash'); expect(o('claude', ['claude-haiku-4-5', 'claude-opus-5-5', 'claude-opus-5-6'])).toBe('claude-opus-5-6'); expect(o('openai', ['gpt-4', 'gpt-5.2', 'gpt-5.2-mini'])).toBe('gpt-5.2'); expect(o('openai', [])).toBeUndefined() })
  it('hata iletileri', () => { const h = (k: number, m: string) => hataMetni(k, JSON.stringify({ error: { message: m } })).msg; expect(h(401, 'x')).toMatch(/Anahtar/); expect(h(400, 'API key not valid. Please pass a valid API key.')).toMatch(/Anahtar/); expect(h(400, 'Please pass a valid API key')).toMatch(/Anahtar/); expect(h(429, 'Rate limit')).toMatch(/kota/); expect(h(400, 'Your credit balance is too low')).toMatch(/bakiye/); expect(h(400, 'maximum context length is 8192')).toMatch(/bağlam/); expect(hataMetni(502, '<html><b>Bad gateway</b></html>')).toEqual({ msg: 'Sağlayıcı şu an yanıt veremiyor. Biraz sonra yeniden dene.', ayrinti: 'Bad gateway' }); expect(hataMetni(400, '[{"error":{"message":"dizi"}}]').ayrinti).toBe('dizi') })
})
