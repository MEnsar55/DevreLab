/** Arayüz dilinin seçimi. Sözlük yalnız İngilizce kullanılınca indirilir. */
import { dil, sozlukYukle } from '../../core/ceviri'
import { masaustu } from '../masaustu'
export type Dil = 'tr' | 'en'
let yuklu = false
export async function dilUygula(d: Dil) {
  if (d === 'en' && !yuklu) { sozlukYukle((await import('../../core/en.txt?raw')).default); yuklu = true }
  dil.en = d === 'en'; document.documentElement.lang = d; void masaustu?.dil(dil.en)
}
/** Kayıtlı seçim; yoksa önceden kullananlarda Türkçe, ilk açılışta bilgisayarın dili */
export function ilkDil(): Dil { const k = localStorage.getItem('devrelab:dil'); if (k === 'tr' || k === 'en') return k; return localStorage.getItem('devrelab:doc') || /^tr\b/i.test(navigator.language) ? 'tr' : 'en' }
