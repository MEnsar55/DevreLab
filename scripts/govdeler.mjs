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
// üst kol: dirsek mili x=150, z=35 çevresinde döner
const U = [kutu3(135, -30, 5, 260, 30, 8), kutu3(135, -33, 5, 260, -30, 65), kutu3(135, 30, 5, 260, 33, 65), kutu3(257, -30, 8, 260, 30, 65)]; void dik
mkdirSync('public/ornekler/govde', { recursive: true }); writeFileSync('public/ornekler/govde/onkol.stl', stlYaz(P)); writeFileSync('public/ornekler/govde/ustkol.stl', stlYaz(U)); console.log('gövdeler yazıldı')
