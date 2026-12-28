---
ad: Ek Sensörler
surum: 1.2.0
aciklama: Alev, ses, engel, çizgi, yağmur, gaz, ışık, dokunmatik, nabız, pH ve benzeri modüller
---

```parca
id: alev-sensoru
ad: Alev Sensörü (KY-026)
takma: ky-026 flame
kategori: Sensörler
aciklama: Alevin kızılötesi ışığını görür. Alev varken DO LOW olur.
ust: VCC GND DO AO
surgu: alev 0..100 = 0 %
cikis: AO = VCC*(1-alev/105)
cikis: DO = eger(alev>40,0,VCC)
yuk: VCC 15mA
```

```parca
id: ses-sensoru
ad: Ses Sensörü (KY-038)
takma: ky-038 mikrofon sound
kategori: Sensörler
aciklama: Ses şiddeti. Gürültüde DO LOW olur, AO dalgalanır.
ust: VCC GND DO AO
surgu: ses 0..100 = 5 %
cikis: AO = VCC*(0.5+0.5*ses/100*sin(6283*t))
cikis: DO = eger(ses>50,0,VCC)
yuk: VCC 4mA
```

```parca
id: engel-sensoru
ad: Kızılötesi Engel Sensörü
takma: fc-51 ir-engel
kategori: Sensörler
aciklama: 30 cm içinde engel varsa OUT LOW olur.
ust: VCC GND OUT
surgu: mesafe 1..80 = 60 cm
cikis: OUT = eger(mesafe<30,0,VCC)
yuk: VCC 20mA
```

```parca
id: cizgi-sensoru
ad: Çizgi Sensörü (TCRT5000)
takma: tcrt5000 line
kategori: Sensörler
aciklama: Siyah çizgide DO HIGH, beyaz zeminde LOW.
ust: VCC GND DO AO
surgu: siyah 0..100 = 0 %
cikis: AO = VCC*(0.1+0.85*siyah/100)
cikis: DO = eger(siyah>50,VCC,0)
yuk: VCC 20mA
```

```parca
id: cizgi-sensoru-5
ad: 5 Kanal Çizgi Sensörü
takma: qtr-5 cizgi5
kategori: Sensörler
aciklama: Çizgi izleyen robot için. Çizginin altındaki kanal HIGH olur.
baglanti: kabloyla
ust: VCC GND S1 S2 S3 S4 S5
surgu: cizgi -100..100 = 0 %
cikis: S1 = eger(abs(cizgi-(-80))<30,VCC,0)
cikis: S2 = eger(abs(cizgi-(-40))<30,VCC,0)
cikis: S3 = eger(abs(cizgi-(0))<30,VCC,0)
cikis: S4 = eger(abs(cizgi-(40))<30,VCC,0)
cikis: S5 = eger(abs(cizgi-(80))<30,VCC,0)
yuk: VCC 50mA
```

```parca
id: yagmur-sensoru
ad: Yağmur Sensörü
takma: rain
kategori: Sensörler
aciklama: Islandıkça AO düşer.
baglanti: kabloyla
ust: VCC GND DO AO
surgu: yagmur 0..100 = 0 %
cikis: AO = VCC*(1-0.9*yagmur/100)
cikis: DO = eger(yagmur>40,0,VCC)
yuk: VCC 10mA
```

```parca
id: su-seviye
ad: Su Seviye Sensörü
takma: water-level
kategori: Sensörler
aciklama: Su yükseldikçe çıkış artar.
baglanti: kabloyla
ust: VCC GND S
surgu: su 0..100 = 0 %
cikis: S = VCC*0.65*su/100
yuk: VCC 20mA
```

```parca
id: hall-sensoru
ad: Hall (Manyetik) Sensör
takma: a3144 ky-003
kategori: Sensörler
aciklama: Mıknatıs yaklaşınca OUT LOW olur.
ust: VCC GND OUT
surgu: miknatis 0..100 = 0 %
cikis: OUT = eger(miknatis>50,0,VCC)
yuk: VCC 5mA
```

```parca
id: titresim-sensoru
ad: Titreşim Sensörü (SW-420)
takma: sw-420 vibration
kategori: Sensörler
aciklama: Sarsıntıda DO hızla açılıp kapanır.
ust: VCC GND DO
surgu: titresim 0..100 = 0 %
cikis: DO = eger(titresim>30,VCC*(sin(300*t)>0),0)
yuk: VCC 3mA
```

```parca
id: egim-sensoru
ad: Eğim Anahtarı (SW-520D)
takma: sw-520d tilt
kategori: Sensörler
aciklama: 45 derecenin üstünde konum değiştirir.
ust: VCC GND DO
surgu: egim 0..90 = 0 °
cikis: DO = eger(egim>45,VCC,0)
yuk: VCC 2mA
```

```parca
id: dokunmatik
ad: Dokunmatik Düğme (TTP223)
takma: ttp223 touch
kategori: Sensörler
aciklama: Dokununca SIG HIGH olur.
ust: VCC GND SIG
surgu: dokunma 0..1 = 0
cikis: SIG = eger(dokunma>0.5,VCC,0)
yuk: VCC 1mA
```

```parca
id: mq135
ad: MQ-135 Hava Kalitesi
takma: hava-kalitesi
kategori: Sensörler
aciklama: CO2, amonyak, duman. Isınması gerekir, çok akım çeker.
ust: VCC GND DO AO
surgu: kirlilik 0..100 = 15 %
cikis: AO = VCC*(0.1+0.8*kirlilik/100)
cikis: DO = eger(kirlilik>50,0,VCC)
yuk: VCC 150mA
```

```parca
id: mq3
ad: MQ-3 Alkol Sensörü
takma: alkol
kategori: Sensörler
aciklama: Nefesteki alkol.
ust: VCC GND DO AO
surgu: alkol 0..100 = 0 %
cikis: AO = VCC*(0.1+0.8*alkol/100)
cikis: DO = eger(alkol>50,0,VCC)
yuk: VCC 150mA
```

```parca
id: mq7
ad: MQ-7 Karbonmonoksit
takma: karbonmonoksit co
kategori: Sensörler
aciklama: Karbonmonoksit gazı.
ust: VCC GND DO AO
surgu: co 0..100 = 0 %
cikis: AO = VCC*(0.1+0.8*co/100)
cikis: DO = eger(co>50,0,VCC)
yuk: VCC 150mA
```

```parca
id: uv-sensoru
ad: UV Sensörü (GUVA-S12SD)
takma: guva ultraviyole
kategori: Sensörler
aciklama: Her UV indeksi için 0,1 V.
ust: VCC GND OUT
surgu: uv 0..11 = 3
cikis: OUT = 0.1*uv
yuk: VCC 1mA
```

```parca
id: nabiz-sensoru
ad: Nabız Sensörü
takma: pulse-sensor kalp-atisi
kategori: Sensörler
aciklama: Her kalp atışında çıkışta tepe oluşur.
baglanti: kabloyla
ust: VCC GND S
surgu: nabiz 40..180 = 75 atım/dk
cikis: S = VCC*(0.5+0.25*pow(max(0,sin(6.2832*nabiz/60*t)),6)-0.04*max(0,sin(6.2832*nabiz/60*t-1.2)))
yuk: VCC 4mA
```

```parca
id: sharp-mesafe
ad: Sharp Kızılötesi Mesafe (10-80 cm)
takma: gp2y0a21 sharp
kategori: Sensörler
aciklama: Uzaklaştıkça gerilim eğri biçimde düşer.
baglanti: kabloyla
ust: VCC GND OUT
surgu: mesafe 10..80 = 30 cm
cikis: OUT = min(3.1,27.86*pow(mesafe,-1.15))
yuk: VCC 30mA
```

```parca
id: gerilim-sensoru
ad: Gerilim Ölçme Modülü (0-25 V)
takma: voltage-sensor
kategori: Sensörler
aciklama: VIN gerilimini 5e böler. Ölçülen devreyle GND ortak olmalı.
ust: VCC GND S VIN
cikis: S = min(VCC,VIN/5)
yuk: VCC 1mA
```

```parca
id: akim-sensoru
ad: Akım Sensörü ACS712 (benzetim)
takma: acs712
kategori: Sensörler
aciklama: Sıfır akımda VCC/2, amper başına 185 mV. Akım sürgüyle verilir.
ust: VCC GND OUT
surgu: akim -5..5 = 0 A
cikis: OUT = VCC/2+0.185*akim
yuk: VCC 10mA
```

```parca
id: fsr-modul
ad: Kuvvet Sensörü (FSR)
takma: fsr kuvvet
kategori: Sensörler
aciklama: Bastıkça çıkış artar.
baglanti: kabloyla
ust: VCC GND AO
surgu: kuvvet 0..100 = 0 N
cikis: AO = VCC*kuvvet/(kuvvet+25)
yuk: VCC 1mA
```

```parca
id: esneklik-sensoru
ad: Esneklik (Flex) Sensörü
takma: flex
kategori: Sensörler
aciklama: Büküldükçe çıkış düşer.
baglanti: kabloyla
ust: VCC GND AO
surgu: bukulme 0..90 = 0 °
cikis: AO = VCC*10/(10+25+bukulme*0.8)
yuk: VCC 1mA
```

```parca
id: ph-sensoru
ad: pH Sensörü
takma: ph
kategori: Sensörler
aciklama: pH 7 iken 2,5 V; asitte yükselir.
baglanti: kabloyla
ust: VCC GND PO
surgu: ph 0..14 = 7
cikis: PO = 2.5+(7-ph)*0.18
yuk: VCC 5mA
```

```parca
id: tds-sensoru
ad: TDS Su Kalitesi
takma: tds
kategori: Sensörler
aciklama: Sudaki çözünmüş madde.
baglanti: kabloyla
ust: VCC GND A
surgu: tds 0..1000 = 200 ppm
cikis: A = 2.3*tds/1000
yuk: VCC 5mA
```

```parca
id: bulaniklik
ad: Bulanıklık Sensörü
takma: turbidity
kategori: Sensörler
aciklama: Su bulandıkça gerilim düşer.
baglanti: kabloyla
ust: VCC GND A
surgu: bulanik 0..100 = 0 %
cikis: A = 4.2*(1-bulanik/125)
yuk: VCC 30mA
```

```parca
id: mikrodalga-hareket
ad: Mikrodalga Hareket (RCWL-0516)
takma: rcwl-0516
kategori: Sensörler
aciklama: Duvar arkasından bile hareket algılar.
ust: VCC GND OUT
surgu: hareket 0..1 = 0
cikis: OUT = eger(hareket>0.5,3.3,0)
yuk: VCC 3mA
```

```parca
id: lazer-modul
ad: Lazer Modülü (KY-008)
takma: ky-008 lazer
kategori: Sensörler
aciklama: Kırmızı lazer. Göze tutma.
ust: VCC GND S
yuk: VCC 25mA
```

```parca
id: mq4
ad: MQ-4 Doğalgaz (Metan)
takma: metan-sensoru
kategori: Sensörler
aciklama: Doğalgaz arttıkça AO gerilimi yükselir. Gerçekte 24 saat ön ısıtma ister.
ust: VCC GND DO AO
surgu: gaz 0..100 = 5 %
cikis: AO = VCC*(0.08+0.0088*gaz)
cikis: DO = eger(gaz>50,0,VCC)
yuk: VCC 150mA
```

```parca
id: mq9
ad: MQ-9 Karbonmonoksit ve Yanıcı Gaz
takma: mq-9
kategori: Sensörler
aciklama: Gaz arttıkça AO gerilimi yükselir.
ust: VCC GND DO AO
surgu: gaz 0..100 = 5 %
cikis: AO = VCC*(0.06+0.009*gaz)
cikis: DO = eger(gaz>50,0,VCC)
yuk: VCC 150mA
```

```parca
id: ldr-modul
ad: Işık Sensörü Modülü (LDR)
takma: isik-modul fotodirenc-modul
kategori: Sensörler
aciklama: Işık arttıkça AO düşer; DO karanlıkta HIGH olur.
ust: VCC GND DO AO
surgu: isik 0..100 = 50 %
cikis: AO = VCC*(0.95-0.009*isik)
cikis: DO = eger(isik<40,VCC,0)
yuk: VCC 2mA
```

```parca
id: kapasitif-nem
ad: Kapasitif Toprak Nem Sensörü
takma: capacitive-soil
kategori: Sensörler
aciklama: Paslanmaz. Nem arttıkça gerilim düşer.
baglanti: kabloyla
ust: GND VCC AOUT
surgu: nem 0..100 = 40 %
cikis: AOUT = min(VCC,3)*(0.93-0.0055*nem)
yuk: VCC 5mA
```

```parca
id: mikrofon-max4466
ad: Mikrofon Modülü (MAX4466)
takma: max4466 mikrofon
kategori: Sensörler
aciklama: Ses dalgasını besleme geriliminin yarısı çevresinde verir.
ust: VCC GND OUT
surgu: ses 0..100 = 20 %
cikis: OUT = VCC*(0.5+0.0045*ses*sin(6.2832*440*t))
yuk: VCC 1mA
```

```parca
id: hall-analog
ad: Analog Hall Sensörü (49E)
takma: 49e ss49e manyetik-analog
kategori: Sensörler
aciklama: Mıknatıs yokken VCC/2; kutba göre artar ya da azalır.
ust: VCC GND OUT
surgu: alan -100..100 = 0 mT
cikis: OUT = max(0.8,min(VCC-0.8,VCC/2+0.018*alan))
yuk: VCC 6mA
```

```parca
id: ntc-modul
ad: NTC Sıcaklık Modülü
takma: termistor-modul ky-013
kategori: Sensörler
aciklama: 10k NTC ve 10k dirençli gerilim bölücü. Sıcaklık arttıkça çıkış düşer.
ust: VCC GND AO
surgu: sicaklik -20..100 = 25 °C
cikis: AO = VCC*exp(3950*(1/(sicaklik+273.15)-1/298.15))/(1+exp(3950*(1/(sicaklik+273.15)-1/298.15)))
yuk: VCC 1mA
```

```parca
id: manyetik-kapi
ad: Manyetik Kapı Sensörü Modülü
takma: reed kapi-sensoru
kategori: Sensörler
aciklama: Kapı kapalıyken OUT LOW, açılınca HIGH olur.
baglanti: kabloyla
ust: VCC GND OUT
surgu: acik 0..1 = 0
cikis: OUT = eger(acik>0.5,VCC,0)
yuk: VCC 1mA
```
