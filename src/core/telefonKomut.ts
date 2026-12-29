/** Programın telefondan beklediği sözcükleri koddan çıkarır: karşılaştırılan her metin, telefonda hazır bir düğme olur */
const DISLA = /^(AT\b|AT\+|OK$|ERROR|FAIL|RING|NO CARRIER|BUSY|\+|>|HTTP|SEND|CONNECT|CLOSED|SHUT|SMS|READY|Content|\\)/i
export function komutlar(kod: string): string[] {
  const s = kod.replace(/\/\*[^]*?\*\//g, '').replace(/^\s*#(?!include|define).*$/gm, '').replace(/(^|[^:])\/\/.*$/gm, '$1').replace(/\s#\s.*$/gm, ''), o: { i: number; m: string }[] = []
  const ek = (re: RegExp, k = 1) => { for (const m of s.matchAll(re)) { const t = m[k]; if (t && t.length <= 24 && /^[\p{L}\d*#][^"\\]*$/u.test(t) && !DISLA.test(t)) o.push({ i: m.index, m: t }) } }
  ek(/[!=]=\s*(?:F\(\s*)?b?"([^"\n]*)"/g); ek(/[!=]=\s*b?'([^'\n]+)'/g); ek(/\bcase\s+'([^'\n])'/g); ek(/\.(?:equals|equalsIgnoreCase|startsWith|startswith|indexOf|find)\(\s*(?:F\(\s*)?b?["']([^"'\n]*)["']/g); ek(/\bstr(?:n?cmp|n?casecmp|str)\(\s*\w+\s*,\s*"([^"\n]*)"/g); ek(/\bb?["']([^"'\n]+)["']\s+in\s+\w/g)
  return [...new Set(o.sort((a, b) => a.i - b.i).map(x => x.m))].slice(0, 16)
}
/** readString() satır sonunu da metne katar; öyle bir programda satır sonu gönderilmez */
export const satirSonu = (kod: string) => !/\.readString\(\s*\)/.test(kod) || /readStringUntil|'\\n'/.test(kod)
/** Kodda kartın kendi Bluetooth'u kullanılıyor mu */
export const btKodu = (kod: string) => /#include\s*[<"](BluetoothSerial|BLEDevice)\.h/.test(kod)
