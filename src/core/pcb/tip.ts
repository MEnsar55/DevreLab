import type { Netlist } from '../netlist'
import type { Diag } from '../types'
/** Pedin yerel tanımı. sk: 'o' yuvarlak/oval, 'r' dikdörtgen. smd ise yalnız kendi katmanındadır. */
export interface PedT { p: string; x: number; y: number; w: number; h: number; sk: 'o' | 'r'; drill: number; net: number; smd?: boolean; g?: string; /** Pedden geçen akım (A): artı yük, eksi kaynak */ akim?: number; /** Alana kolsuz, doğrudan oturur (iki kol sığmadı ya da akımı yüksek) */ duz?: boolean }
export interface Pad extends PedT { c: string; kat: 0 | 1 }
export interface Foot { c: string; /** Çıplak entegre: beslemesinin yanında kondansatör ister */ ic?: boolean; /** Gövde ölçüsü tahminse mm olarak en ve boy; sipariş öncesi ölçülmeli */ tahmin?: [number, number]; kart?: boolean; ref: string; val: string; x: number; y: number; rot: number; alt?: boolean; kilit?: boolean; pads: PedT[]; w: number; h: number; ox: number; oy: number; type: string; kilif: string; sm: boolean; /** Kablo ve fiş girişlerinin önünde boş kalması gereken yer (yerel eksende x0, y0, x1, y1) */ giris?: { ad: string; r: [number, number, number, number] }[] }
export interface Track { x1: number; y1: number; x2: number; y2: number; layer: 0 | 1; net: number; w: number; oto?: boolean }
export interface Via { x: number; y: number; net: number; w: number; drill: number; oto?: boolean }
export interface Delik { x: number; y: number; d: number }
export interface Yazi { x: number; y: number; h: number; s: string; kat: 0 | 1; rot: number }
export interface Kural { iz: number; guc: number; aralik: number; via: number; viaDelik: number; kenar: number; katman: 1 | 2; dolgu: 'yok' | 'alt' | 'ust' | 'iki'; /** Bakır kalınlığı, oz */ bakir: number; /** Yüksek akımlı hatlar çevrelerindeki boş bakıra yayılır */ alan: 'oto' | 'yok' }
export interface PcbHata extends Diag { xy?: [number, number] }
export interface Pcb {
  w: number; h: number; yar: number; feet: Foot[]; tracks: Track[]; vias: Via[]; pads: Pad[]; delikler: Delik[]; yazilar: Yazi[]
  kural: Kural; genis: Map<number, number>; elle: boolean
  unrouted: { a: Nokta; b: Nokta; net: number }[]; diags: PcbHata[]; nets: Netlist; dolgu: Dolgu[]
  /** Akıma göre kalınlaşan yollar sığmadıysa bu oranda inceltilir; 0 kural genişliğidir */ kalin?: number; /** İki yüzde birden yayılan hatlar */ cift?: number[]; /** Yeri dar kaldığı için alanı önce açılan hatlar */ once?: number[]; /** GND'yi bölmesin diye daraltılan alanlar: "ağ:yüz" → oran */ dar?: Record<string, number>; /** Gerçek bakırda akım, ısınma ve gerilim düşümü */ guc?: GucRapor
}
export interface GucHat { net: number; ad: string; gnd: boolean; volt?: number; A: number; /** En yüklü yerin 10 °C sınırına oranı */ oran: number; isi: number; ne: 'yol' | 'gecis' | 'kol' | 'alan'; neA: number; sinir: number; w: number; xy: [number, number]; dusum: number; uc: string; alan: boolean; kopuk: string[] }
export interface GucRapor { hatlar: GucHat[]; yukler: { c: string; pin: string; A: number; volt?: number; dusum: number; xy: [number, number] }[]; yol: Map<Track, number>; via: Map<Via, number>; /** Isı haritası: 1 mm'lik karelerde ortamdan fark (°C) */ isi: { w: number; h: number; T: Float32Array; en: number; xy: [number, number] } }
export interface Nokta { x: number; y: number; ad: string }
/** Bir katmandaki bakır alan. dolu: pedler alana doğrudan oturur (güç alanı), değilse ısı kollarıyla bağlanır. bol: hücrenin ait olduğu bakır parçası; poli: büyükten küçüğe kapalı eğriler */
export interface Dolgu { kat: 0 | 1; net: number; dolu?: boolean; g: number; W: number; H: number; bol: Int32Array; poli: { p: [number, number][]; delik: boolean }[] }
export const KURAL: Kural = { iz: 0.4, guc: 0.6, aralik: 0.2, via: 0.8, viaDelik: 0.4, kenar: 0.5, katman: 2, dolgu: 'alt', bakir: 1, alan: 'oto' }
export const HAZIR: Record<string, { ad: string; acik: string; k: Kural }> = {
  fabrika: { ad: 'Fabrika (rahat)', acik: 'Her üreticide sorunsuz, elle lehimlemesi kolay.', k: KURAL },
  ince: { ad: 'Fabrika (sık)', acik: 'Küçük ve yoğun kartlar için ince yol.', k: { ...KURAL, iz: 0.25, guc: 0.5, aralik: 0.16, via: 0.6, viaDelik: 0.3 } },
  ev: { ad: 'Evde baskı (tek yüz)', acik: 'Ütü veya boya yöntemi: kalın yol, yalnız alt katman, via yok.', k: { ...KURAL, iz: 0.8, guc: 1.2, aralik: 0.4, via: 1.6, viaDelik: 0.8, kenar: 1, katman: 1, dolgu: 'yok' } },
}
