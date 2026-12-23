import type { BoardInfo } from '../types'
import { compileSketch, type Compiled } from './codegen'
import { compilePython } from './python'
import { isPython } from './dil'
export { isPython }
export const pyKart = (b: BoardInfo) => b.fam !== 'avr' && b.fam !== 'ra4m1'
export function derle(src: string, bd: BoardInfo): Compiled {
  const py = isPython(src), hata = (kod: string, msg: string, coz: string): Compiled => ({ js: '', diags: [{ sev: 'hata', kod, msg, coz, line: 1, src: 'kod' }], uses: [], globals: [], ok: false, libs: new Set() })
  if (py && !pyKart(bd)) return hata('DIL', 'Bu kart Python çalıştıramaz.', 'Arduino C++ yaz ya da ESP32, Pico veya Raspberry Pi kullan.')
  if (!py && bd.fam === 'rpi' && /\bvoid\s+(setup|loop)\b/.test(src)) return hata('DIL', "Raspberry Pi'de Arduino kodu çalışmaz.", 'Python yaz: from gpiozero import LED')
  return py || bd.fam === 'rpi' ? compilePython(src, bd) : compileSketch(src, bd)
}
