// Devre dilinin İngilizce sözcükleri. İki dil de her zaman okunur; hangisinin yazılacağını arayüz dili belirler.
const cift = (s: string) => new Map(s.trim().split(/\s+/).map(x => x.split('=') as [string, string]))
/** Parça türleri; birden çok karşılık "/" ile ayrılır, ilki yazarken kullanılır */
export const TIP = cift(`direnc=resistor kondansator=capacitor elektrolitik=electrolytic/electrolytic-capacitor bobin=inductor potansiyometre=potentiometer buton=button anahtar=switch/slide-switch diyot=diode
 yedi-segment=seven-segment ldr=photoresistor/light-sensor ntc=thermistor hc-sr04=hc-sr04/ultrasonic/distance-sensor pir=pir/motion-sensor toprak-nem=soil-moisture gaz-mq2=gas-mq2/gas-sensor role=relay step-motor=stepper-motor servo=servo
 pil-9v=battery-9v pil-aa4=battery-aa4 guc-kaynagi=power-supply voltmetre=voltmeter ampermetre=ammeter sinyal-uretec=signal-generator ir-led=ir-led max7219-matris=max7219-matrix/led-matrix usb-guc=usb-power adaptor-12v=adapter-12v pil-18650x2=battery-18650x2 pil-cr2032=battery-cr2032/coin-cell
 sigorta=fuse kristal=crystal konnektor-2=connector-2 konnektor-3=connector-3 konnektor-4=connector-4 konnektor-6=connector-6 konnektor-8=connector-8 ir-alici=ir-receiver irf520-modul=irf520-module seviye-cevirici=level-shifter
 alev-sensoru=flame-sensor ses-sensoru=sound-sensor engel-sensoru=obstacle-sensor cizgi-sensoru=line-sensor cizgi-sensoru-5=line-sensor-5 yagmur-sensoru=rain-sensor su-seviye=water-level hall-sensoru=hall-sensor titresim-sensoru=vibration-sensor egim-sensoru=tilt-sensor dokunmatik=touch-sensor
 uv-sensoru=uv-sensor nabiz-sensoru=pulse-sensor sharp-mesafe=sharp-distance gerilim-sensoru=voltage-sensor akim-sensoru=current-sensor fsr-modul=fsr-module/force-sensor esneklik-sensoru=flex-sensor ph-sensoru=ph-sensor tds-sensoru=tds-sensor bulaniklik=turbidity-sensor
 mikrodalga-hareket=microwave-motion lazer-modul=laser-module ldr-modul=ldr-module kapasitif-nem=capacitive-moisture mikrofon-max4466=microphone-max4466 hall-analog=hall-analog ntc-modul=ntc-module manyetik-kapi=door-sensor
 vana=valve/solenoid-valve pompa=pump fan=fan/cooling-fan basinc-sensoru=pressure-sensor adaptor-24v=adapter-24v can-alici=can-transceiver role-2=relay-board-2 role-4=relay-board-4 ssr-modul=ssr-module kapi-kilidi=door-lock breadboard-guc=breadboard-power su-akis=water-flow devir-sensoru=speed-sensor ruzgar-olcer=anemometer insan-varlik=human-presence neopixel-halka=neopixel-ring neopixel-matris=neopixel-matrix can-motor=can-motor hc-05=hc-05/bluetooth-module sim800l=sim800l/sim-module/gsm-module yuk=load`)
/** Özellikler, sürgüler ve seçenekler */
const SOZ = cift(`deger=value guc=power gerilim=voltage kilif=package renk=color tip=type adres=address adet=count icdirenc=internal direnc=resistance akim=current tetik=trigger dalga=wave frekans=frequency genlik=amplitude ofset=offset cikis=output
 konum=position sicaklik=temperature nem=humidity isik=light mesafe=distance hareket=motion gaz=gas basinc=pressure agirlik=weight donus=rotation yatis=roll yunuslama=pitch kod=code tus=key basili=pressed gonder=send
 alev=flame ses=sound siyah=black cizgi=line yagmur=rain su=water miknatis=magnet titresim=vibration egim=tilt dokunma=touch kirlilik=pollution alkol=alcohol nabiz=pulse kuvvet=force bukulme=bend bulanik=turbidity alan=field acik=open
 kirmizi=red mavi=blue yesil=green sari=yellow turuncu=orange mor=purple beyaz=white gri=gray kahverengi=brown pembe=pink camgobegi=cyan
 delikli=tht aktif=active pasif=passive katot=cathode anot=anode sinus=sine kare=square ucgen=triangle klemens=terminal modul=module kablolu=wired kapasite=capacity bobin=coil kimlik=id sira=rowspacing aralik=range aci=angle model=model ad=name sifre=passcode hiz=baud numara=number sinyal=signal tork=torque evet=yes hayir=no
 kart=card okut=present engel=walls parazit=interference dokun=touching dokunX=touchX dokunY=touchY enlem=latitude boylam=longitude rakim=altitude uydu=satellites surat=speed cisim=object ortam=ambient debi=flow devir=revs ruzgar=wind takili=attached gurultu=noise insan=person hucre=cells dosya=files yon=heading tus1=key1 tus2=key2 tus3=key3 tus4=key4`)
const ters = new Map([...SOZ].map(([a, b]) => [b, a])); ters.set('grey', 'gri'); ters.set('through-hole', 'delikli')
const tipTers = new Map([...TIP].flatMap(([a, b]) => b.split('/').map(x => [x, a] as [string, string])))
export const tipEn = (id: string) => TIP.get(id)?.split('/')[0] ?? id
export const tipDiger = (id: string) => TIP.get(id)?.split('/') ?? []
/** İngilizce parça adının kaynak kimliği (kurulu olmayan paketleri bulmak için) */
export const tipTr = (n: string) => tipTers.get(n)
export const sozEn = (s: string) => SOZ.get(s) ?? s
export const sozTr = (s: string) => ters.get(s) ?? s
/** Bir ileti içindeki seçenek listesini çevirir: "renk=kirmizi|mavi" */
export const belirtec = (s: string) => s.replace(/[\p{L}][\p{L}\d-]*[+-]?/gu, x => /^(ust|alt)[+-]?$/.test(x) ? x.replace('ust', 'top').replace('alt', 'bottom') : SOZ.get(x) ?? TIP.get(x)?.split('/')[0] ?? x)
/** Kart ve parça tanımı anahtarları */
export const ANAHTAR: Record<string, string> = Object.fromEntries('name=ad camera=kamera flash=flas description=aciklama alias=takma category=kategori color=renk left=sol right=sag top=ust bottom=alt slider=surgu output=cikis load=yuk shape=sekil constants=sabit wireless=kablosuz ledinverted=ledters width=genislik height=yukseklik size=olcu weight=agirlik voltage=gerilim connection=baglanti button=dugme switch=anahtar setting=ayar contact=kontak resistance=direnc pulse=darbe serial=seri register=yazmac reply=yanit drawing=cizim base=zemin source=kaynak reading=okuma upload=yukle chip=yonga supply=besleme efficiency=verim holes=delikler sockets=soketler'.split(' ').map(x => x.split('=')))
export const BLOK: Record<string, string> = { circuit: 'devre', test: 'senaryo', board: 'kart', part: 'parca', layout: 'yerlesim', system: 'sistem', materials: 'malzeme', shape: 'sekil' }
const BLOKEN: Record<string, string> = Object.fromEntries(Object.entries(BLOK).map(([a, b]) => [b, a]))
export const blokEn = (b: string) => BLOKEN[b] ?? b
const DURUM = cift('on=yanıyor lit=yanıyor off=sönük beeping=ötüyor sounding=ötüyor silent=sessiz spinning=dönüyor stopped=duruyor engaged=çekili released=bırakılmış open=açık closed=kapalı'), NICE = cift('angle=açı current=akım voltage=gerilim speed=devir')
/** İngilizce senaryo satırını Türkçe karşılığına çevirir; Türkçe satır olduğu gibi kalır */
export function senaryoTr(s: string): string {
  { const t = s.replace(/^bluetooth\s+connect\b/i, 'bluetooth bağlan').replace(/^bluetooth\s+disconnect\b/i, 'bluetooth kes').replace(/^bluetooth\s+send\b/i, 'bluetooth yaz').replace(/^call\b/i, 'ara').replace(/^answer$/i, 'aramayı aç').replace(/^hang\s*up$/i, 'aramayı kapat').replace(/^key\s+(?=[\d*#]$)/i, 'tuş ').replace(/^check\s+(?=(?:bluetooth|sms)\s+")/i, 'kontrol ').replace(/^check\s+call\s+(?:is\s+)?(ringing|active|none)$/i, (_, k) => 'kontrol arama ' + ({ ringing: 'çalıyor', active: 'açık', none: 'yok' } as Record<string, string>)[k.toLowerCase()]); if (t !== s) return t }
  const m = s.match(/^(wait|press|release|set|send|request|check)\b\s*([^]*)$/i); if (!m) return s; const k = m[1].toLowerCase(); let r = m[2]
  if (k !== 'check') return ({ wait: 'bekle', press: 'bas', release: 'bırak', set: 'ayarla', send: 'yaz', request: 'istek' } as Record<string, string>)[k] + ' ' + r
  if (/^no\s+errors?$/i.test(r)) return 'kontrol hata yok'
  r = r.replace(/^serial(?=\s)/i, 'seri').replace(/^(\S+)\s+(?:is\s+)?(\w+)$/i, (a, c, d) => DURUM.has(d.toLowerCase()) ? c + ' ' + DURUM.get(d.toLowerCase()) : a)
  return 'kontrol ' + r.replace(/^([^\s"]+)\s+(angle|current|voltage|speed)\b/i, (_, c, d) => c + ' ' + NICE.get(d.toLowerCase()))
}
