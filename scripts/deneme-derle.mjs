// Test için ayrı kimlikli (açık DevreLab ile çakışmayan) program derler
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync } from 'node:fs'
execFileSync(process.execPath, ['node_modules/@tauri-apps/cli/tauri.js', 'build', '--no-bundle', '--config', JSON.stringify({ identifier: 'app.devrelab.deneme' })], { stdio: 'inherit' })
mkdirSync('.shots/deneme', { recursive: true }); copyFileSync('src-tauri/target/release/devrelab.exe', '.shots/deneme/devrelab-deneme.exe')
