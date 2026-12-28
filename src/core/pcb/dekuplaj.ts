import type { Foot } from './tip'
/** Beslemesinin yanında 100 nF ister: çıplak entegreler. Modüllerin kendi kondansatörü vardır. */
export const BESLEME = /^(VCC|VDD|V\+|VS|VCC1|VCC2)$/
export const entegreMi = (f: Foot) => !!f.ic && f.pads.some(p => BESLEME.test(p.p) && p.net >= 0)
export function dekuplaj(feet: Foot[], gndMi: (n: number) => boolean): { ic: Foot; ped: number; kon?: Foot }[] {
  const bos = new Set(feet.filter(f => f.type === 'kondansator'))
  return feet.filter(entegreMi).flatMap(ic => { const ped = ic.pads.findIndex(p => BESLEME.test(p.p) && p.net >= 0), n = ic.pads[ped].net; if (!ic.pads.some(p => p.net >= 0 && gndMi(p.net))) return []; const kon = [...bos].find(c => c.pads.some(p => p.net === n) && c.pads.some(p => p.net >= 0 && gndMi(p.net))); if (kon) bos.delete(kon); return [{ ic, ped, kon }] })
}
