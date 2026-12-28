// Koordinat birimi: 10 px = 2.54 mm (100 mil). Tüm pinler 10 px ızgarada durur.
export type PinType = 'pwr' | 'gnd' | 'io' | 'in' | 'out' | 'pas' | 'nc'
export interface PinDef {
  n: string            // benzersiz ad
  a?: string[]         // takma adlar
  x: number; y: number
  t?: PinType
  v?: number           // besleme gerilimi (pwr çıkışları)
  g?: string           // parça içinde birbirine bağlı pin grubu
  gpio?: number
  hide?: boolean
}
/** Gerçek gövde ölçüsü (mm) ve ağırlığı (g). en: x, boy: y, yukseklik: z */
export interface Fizik { en: number; boy: number; yukseklik: number; agirlik?: number; delikler?: [number, number, number][]; soketler?: Soket[]; sicak?: boolean; kaynak: 'veri' | 'olcum' | 'tahmin' }
/** Fiş takılan yüz. konum: kenar boyunca ortası, gen: genişliği, bosluk: önünde boş kalması gereken yer (mm) */
export interface Soket { ad: string; kenar: 'sol' | 'sag' | 'ust' | 'alt'; konum: number; gen: number; bosluk: number }
export interface PropDef { ad: string; tip: 'sayi' | 'metin' | 'secim' | 'bool'; def: any; birim?: string; sec?: string[] }
export interface InputDef { k: string; ad: string; tip: 'surgu' | 'dugme' | 'anahtar' | 'tuslar'; min?: number; max?: number; step?: number; def: any; birim?: string }
export type Family = 'avr' | 'esp32' | 'esp32s2' | 'esp32s3' | 'esp32c3' | 'esp8266' | 'rp2040' | 'stm32' | 'rpi' | 'ra4m1'
export interface BoardInfo {
  fam: Family; vio: number; adcBits: number; intBits: 16 | 32; mhz: number
  led?: number; ledTers?: boolean; kablosuz?: boolean; fiz?: Record<number, number>; sda?: number; scl?: number
  pwm: (g: number) => boolean; adc: (g: number) => boolean; inOnly: (g: number) => boolean
  maxMa: number; consts: Record<string, number>; notes: Record<number, string>
}
export interface PartDef {
  id: string; ad: string; kat: string; alias: string[]; w: number; h: number
  pins: PinDef[]; props: Record<string, PropDef>; inputs?: InputDef[]
  acik: string
  thru?: [string, string]        // zincirde (a -> r1 -> b) giriş/çıkış pinleri
  ref: string                    // PCB/şema referans öneki
  board?: BoardInfo
  renk?: string
  behav?: { outs: { pin: string; expr: string }[]; loads: { pin: string; ma: number }[] }
  custom?: boolean
  mm?: { pins?: Record<string, [number, number]>; w: number; h: number; ox: number; oy: number }
  yukseklik?: number             // 3B gövde yüksekliği (mm)
  gerilim?: number               // özel parçanın anma gerilimi; yükü buna göre hesaplanır
  kablolu?: boolean              // karta oturmaz, kabloyla bağlanır: PCB'de yalnız konnektörü olur
  fizik?: Partial<Fizik>
}
export interface Comp { id: string; type: string; props: Record<string, any>; line: number; plug?: { c: string; p: string }; x: number; y: number; rot: 0 | 90 | 180 | 270; placed: boolean }
export interface End { c: string; p: string; fixed?: boolean }
export interface Wire { a: End; b: End; color?: string; line: number }
export type Sev = 'hata' | 'uyari' | 'bilgi'
export interface Diag { sev: Sev; kod: string; msg: string; neden?: string; coz?: string; line?: number; src?: 'devre' | 'kod' | 'kart' | 'sim' | 'pcb' | 'senaryo' | 'sistem' | 'malzeme' | 'sekil'; /** Şekil iletisinin ait olduğu gövde */ govde?: string; comps?: string[]; fix?: { ad: string; run: (src: string) => string }; t?: number }
export interface Circuit { comps: Comp[]; wires: Wire[]; diags: Diag[]; defs: Map<string, PartDef> }
