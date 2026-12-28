/** Parçanın kutunun dışına bakması gereken yeri: ekranın camı, düğmenin başı, milin ucu, sensörün gözü. Ölçüler mm, gövdenin ortasından. */
export interface AcikTanim {
  /** delik: yuvarlak; pencere: köşeli; izgara: hava girsin yeter */ tur: 'delik' | 'pencere' | 'izgara'; b: [number, number]
  /** Aynı parçada birden çok açıklık */ yer?: [number, number][]
  /** Delikten geçebilen uç: çapı ve gövdenin üstünde kalan boyu. Kapak buna göre alçalır */ mil?: [number, number]
  /** Parmakla basılır */ dokun?: boolean
}
const d = (cap: number, x: Partial<AcikTanim> = {}): AcikTanim => ({ tur: 'delik', b: [cap, cap], ...x }), p = (en: number, boy: number, x: Partial<AcikTanim> = {}): AcikTanim => ({ tur: 'pencere', b: [en, boy], ...x }), h = (en: number, boy: number): AcikTanim => ({ tur: 'izgara', b: [en, boy] })
export const ACIK: Record<string, AcikTanim> = {
  led: d(5.6, { mil: [5, 5] }), 'rgb-led': d(5.6, { mil: [5, 5] }), 'ir-led': d(5.6, { mil: [5, 5] }), ldr: d(6),
  buton: d(12, { dokun: true }), anahtar: p(12, 7, { dokun: true }), potansiyometre: d(7.5, { mil: [6, 16] }), encoder: d(7.5, { mil: [6, 20] }), joystick: d(28, { mil: [20, 18] }),
  oled: p(27, 19), lcd1602: p(72, 25), 'lcd1602-i2c': p(72, 25), tm1637: p(31, 15), 'yedi-segment': p(13.5, 20), 'max7219-matris': p(33, 33), dokunmatik: d(12, { dokun: true }),
  'hc-sr04': d(17, { yer: [[-13, 0], [13, 0]], mil: [16, 10] }), pir: d(24, { mil: [23, 13] }), 'ir-alici': p(9, 9), vl53l0x: p(9, 7), bh1750: d(8),
  dht11: h(9, 12), dht22: h(12, 14), bme280: h(9, 9), bmp280: h(9, 9), aht20: h(9, 9), sht31: h(9, 9), buzzer: h(8, 8), 'gaz-mq2': h(17, 17), mq135: h(17, 17), mq3: h(17, 17), mq4: h(17, 17), mq7: h(17, 17), mq9: h(17, 17),
}
/** Dışarıyı görmesi gerekebilen ama gözünün yeri modelden modele değişen sensörler: yer tahmin edilmez, söylenir */
export const GOZ = new Set(['alev-sensoru', 'ses-sensoru', 'engel-sensoru', 'cizgi-sensoru', 'cizgi-sensoru-5', 'yagmur-sensoru', 'uv-sensoru', 'nabiz-sensoru', 'sharp-mesafe', 'mikrodalga-hareket', 'lazer-modul', 'ldr-modul', 'mikrofon-max4466', 'keypad'])
