---
ad: Mantık Entegreleri
surum: 1.0.0
aciklama: CMOS kapılar, Schmitt evirici, analog anahtar, veri seçici ve transistör dizisi
en: Logic ICs | CMOS gates, Schmitt inverter, analog switch, data selector and transistor array
---

```parca
id: 74hc02
ad: 4'lü NOR Kapısı (74HC02)
en: Quad NOR Gate (74HC02) | Output is HIGH only when both inputs are LOW.
takma: nor-kapisi 74ls02
aciklama: İki giriş de LOW ise çıkış HIGH, yoksa LOW.
besleme: 2..6
dip: Y1/1Y A1/1A B1/1B Y2/2Y A2/2A B2/2B GND A3/3A B3/3B Y3/3Y A4/4A B4/4B Y4/4Y VCC
cikis: Y1 = eger(veya(A1>VCC/2,B1>VCC/2),0,VCC)
cikis: Y2 = eger(veya(A2>VCC/2,B2>VCC/2),0,VCC)
cikis: Y3 = eger(veya(A3>VCC/2,B3>VCC/2),0,VCC)
cikis: Y4 = eger(veya(A4>VCC/2,B4>VCC/2),0,VCC)
yuk: VCC 1mA
```

```parca
id: cd4011
ad: 4'lü NAND Kapısı (CD4011)
en: Quad NAND Gate (CD4011) | NAND gates that run on 3-15 V.
takma: 4011
aciklama: 3-15 V ile çalışan NAND kapıları.
besleme: 3..15
dip: A1 B1 Y1 Y2 A2 B2 GND/VSS A3 B3 Y3 Y4 A4 B4 VCC/VDD
cikis: Y1 = eger(ve(A1>VCC/2,B1>VCC/2),0,VCC)
cikis: Y2 = eger(ve(A2>VCC/2,B2>VCC/2),0,VCC)
cikis: Y3 = eger(ve(A3>VCC/2,B3>VCC/2),0,VCC)
cikis: Y4 = eger(ve(A4>VCC/2,B4>VCC/2),0,VCC)
yuk: VCC 1mA
```

```parca
id: cd4001
ad: 4'lü NOR Kapısı (CD4001)
en: Quad NOR Gate (CD4001) | NOR gates that run on 3-15 V.
takma: 4001
aciklama: 3-15 V ile çalışan NOR kapıları.
besleme: 3..15
dip: A1 B1 Y1 Y2 A2 B2 GND/VSS A3 B3 Y3 Y4 A4 B4 VCC/VDD
cikis: Y1 = eger(veya(A1>VCC/2,B1>VCC/2),0,VCC)
cikis: Y2 = eger(veya(A2>VCC/2,B2>VCC/2),0,VCC)
cikis: Y3 = eger(veya(A3>VCC/2,B3>VCC/2),0,VCC)
cikis: Y4 = eger(veya(A4>VCC/2,B4>VCC/2),0,VCC)
yuk: VCC 1mA
```

```parca
id: 74hc14
ad: 6'lı Schmitt Evirici (74HC14)
en: Hex Schmitt Inverter (74HC14) | Inverts its input and ignores noise: useful for button bounce and slow signals.
takma: 74ls14 schmitt
aciklama: Girişi ters çevirir ve paraziti yutar: buton sıçraması ve yavaş sinyaller için iyidir.
besleme: 2..6
dip: A1/1A Y1/1Y A2/2A Y2/2Y A3/3A Y3/3Y GND Y4/4Y A4/4A Y5/5Y A5/5A Y6/6Y A6/6A VCC
cikis: Y1 = eger(A1>eger(Y1>VCC/2,0.6,0.36)*VCC,0,VCC)
cikis: Y2 = eger(A2>eger(Y2>VCC/2,0.6,0.36)*VCC,0,VCC)
cikis: Y3 = eger(A3>eger(Y3>VCC/2,0.6,0.36)*VCC,0,VCC)
cikis: Y4 = eger(A4>eger(Y4>VCC/2,0.6,0.36)*VCC,0,VCC)
cikis: Y5 = eger(A5>eger(Y5>VCC/2,0.6,0.36)*VCC,0,VCC)
cikis: Y6 = eger(A6>eger(Y6>VCC/2,0.6,0.36)*VCC,0,VCC)
yuk: VCC 1mA
```

```parca
id: cd4066
ad: 4'lü Analog Anahtar (CD4066)
en: Quad Analog Switch (CD4066) | Joins A and B while E is HIGH. Passes signals both ways, about 100 ohms when on.
takma: 4066 74hc4066
aciklama: E HIGH iken A ile B birleşir. Sinyali iki yönde geçirir, açıkken direnci 100 ohm kadardır.
besleme: 3..15
dip: A1 B1 B2 A2 E2 E3 GND/VSS A3 B3 B4 A4 E4 E1 VCC/VDD
direnc: A1 B1 = eger(ve(VCC>2.5,E1>VCC/2),100,1000000000)
direnc: A2 B2 = eger(ve(VCC>2.5,E2>VCC/2),100,1000000000)
direnc: A3 B3 = eger(ve(VCC>2.5,E3>VCC/2),100,1000000000)
direnc: A4 B4 = eger(ve(VCC>2.5,E4>VCC/2),100,1000000000)
yuk: VCC 1mA
```

```parca
id: 74hc157
ad: 4'lü Veri Seçici (74HC157)
en: Quad Data Selector (74HC157) | SEL LOW passes the A inputs, SEL HIGH passes the B inputs.
takma: 74ls157
aciklama: SEL LOW iken A, HIGH iken B girişlerini çıkışa verir.
besleme: 2..6
dip: SEL/S A1/1A B1/1B Y1/1Y A2/2A B2/2B Y2/2Y GND Y3/3Y B3/3B A3/3A Y4/4Y B4/4B A4/4A G/EN VCC
cikis: Y1 = eger(ve(G<VCC/2,eger(SEL>VCC/2,B1,A1)>VCC/2),VCC,0)
cikis: Y2 = eger(ve(G<VCC/2,eger(SEL>VCC/2,B2,A2)>VCC/2),VCC,0)
cikis: Y3 = eger(ve(G<VCC/2,eger(SEL>VCC/2,B3,A3)>VCC/2),VCC,0)
cikis: Y4 = eger(ve(G<VCC/2,eger(SEL>VCC/2,B4,A4)>VCC/2),VCC,0)
yuk: VCC 1mA
```

```parca
id: uln2803
ad: 8'li Transistör Dizisi (ULN2803)
en: 8-Channel Transistor Array (ULN2803) | When an input is HIGH its output pulls to GND: drives relays, motors and lamps up to 500 mA. Diodes are built in.
takma: uln2803a
aciklama: Giriş HIGH olunca çıkışı GND'ye çeker: 500 mA'e kadar röle, motor ve lamba sürer. Diyotları içindedir.
dip: IN1 IN2 IN3 IN4 IN5 IN6 IN7 IN8 GND COM OUT8 OUT7 OUT6 OUT5 OUT4 OUT3 OUT2 OUT1
direnc: OUT1 GND = eger(IN1>2,4,10000000)
direnc: IN1 GND = 10000
direnc: OUT2 GND = eger(IN2>2,4,10000000)
direnc: IN2 GND = 10000
direnc: OUT3 GND = eger(IN3>2,4,10000000)
direnc: IN3 GND = 10000
direnc: OUT4 GND = eger(IN4>2,4,10000000)
direnc: IN4 GND = 10000
direnc: OUT5 GND = eger(IN5>2,4,10000000)
direnc: IN5 GND = 10000
direnc: OUT6 GND = eger(IN6>2,4,10000000)
direnc: IN6 GND = 10000
direnc: OUT7 GND = eger(IN7>2,4,10000000)
direnc: IN7 GND = 10000
direnc: OUT8 GND = eger(IN8>2,4,10000000)
direnc: IN8 GND = 10000
```
