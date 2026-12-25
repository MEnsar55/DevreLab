// "Robot eklemi" örneğinin gövdeleri: üstü açık ön kol kutusu ve ona bağlı üst kol. Kaynaktaki ag3 işlevleriyle üretilir.
import { build } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
await build({ configFile: false, logLevel: 'error', publicDir: false, build: { ssr: 'src/core/sistem/ag3.ts', outDir: '.shots/ag3', emptyOutDir: true, rollupOptions: { output: { entryFileNames: 'ag3.mjs' } } } })
const { kutu3, levha, cember, stlYaz } = await import(pathToFileURL(path.resolve('.shots/ag3/ag3.mjs')).href), dik = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
// ön kol: iç ölçü 250x180x70, et 3 mm; sol duvarda USB açıklığı, dört kart ayağı
const X = 125, Y = 90, Z = 70, k = 3, us = process.argv[2]?.split(',').map(Number) ?? [-28.4, 16.1], P = [kutu3(-X - k, -Y - k, -k, X + k, Y + k, 0), kutu3(X, -Y - k, 0, X + k, Y + k, Z), kutu3(-X, -Y - k, 0, X, -Y, Z), kutu3(-X, Y, 0, X, Y + k, Z)]
const [uy, uz] = us, a = 8, h = 6; P.push(kutu3(-X - k, -Y - k, 0, -X, uy - a, Z), kutu3(-X - k, uy + a, 0, -X, Y + k, Z), kutu3(-X - k, uy - a, 0, -X, uy + a, uz - h), kutu3(-X - k, uy - a, uz + h, -X, uy + a, Z))
for (const s of (process.argv[3] ?? '-120.31,-78.31,8;-24.69,-78.31,8;-120.31,18.31,8;-24.69,18.31,8').split(';')) { const [x, y, z] = s.split(',').map(Number); P.push(levha(cember(x, y, 3.6, 32), [cember(x, y, 1.25, 24)], 0, z)) }
// yanak: (x, z) düzleminde çizilip y0..y1 arasına konan levha
const yan = (dis, delik, y0, y1) => { const t = levha(dis, delik, 0, y1 - y0), o = new Float32Array(t.length); for (let i = 0; i < t.length; i += 9) for (const [a, b] of [[0, 0], [3, 6], [6, 3]]) { o[i + b] = t[i + a]; o[i + b + 1] = t[i + a + 2] + y0; o[i + b + 2] = t[i + a + 1] } return o }
// ön koldaki kulaklar ve dirsek milleri (yarıçap 4), eksen x=150, z=35
const mil = cember(150, 35, 4, 32); for (const s of [1, -1]) { const kulak = [[128, 18], [156, 18], [164, 26], [164, 44], [156, 52], [128, 52]]; P.push(yan(kulak, [], s > 0 ? 34 : -37, s > 0 ? 37 : -34), yan(mil, [], s > 0 ? 29 : -34, s > 0 ? 34 : -29)) }
// üst kol: boyun kısmı ince, böylece 100 dereceye kadar ön kolun duvarına değmez; mil yuvası 0,3 mm boşluklu
const yanak = [[150, 21], [195, 21], [195, 5], [260, 5], [260, 65], [195, 65], [195, 43], [170, 43], [158, 47], [150, 49], [141, 45], [136, 35], [141, 25]], yuva = [cember(150, 35, 4.3, 32)]
const U = [kutu3(195, -30, 5, 260, 30, 8), yan(yanak, yuva, -33, -30), yan(yanak, yuva, 30, 33), kutu3(257, -30, 8, 260, 30, 65)]; void dik
mkdirSync('public/ornekler/govde', { recursive: true }); writeFileSync('public/ornekler/govde/onkol.stl', stlYaz(P)); writeFileSync('public/ornekler/govde/ustkol.stl', stlYaz(U)); console.log('gövdeler yazıldı')
