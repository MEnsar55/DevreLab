// Üretilen kurulum dosyasını kolay bulunacak yere ve ada kopyalar
import { copyFileSync, mkdirSync, readFileSync, statSync } from 'node:fs'
const v = JSON.parse(readFileSync('package.json', 'utf8')).version, h = `kurulum/DevreLab-Kurulum-${v}.exe`
mkdirSync('kurulum', { recursive: true }); copyFileSync(`src-tauri/target/release/bundle/nsis/DevreLab_${v}_x64-setup.exe`, h); console.log(`${h} (${(statSync(h).size / 1048576).toFixed(1)} MB)`)
