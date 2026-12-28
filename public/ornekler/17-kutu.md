# Kutulu Gece Lambası (3B baskı)

Hava kararınca lamba yanar. Kartın kutusu ve kapağı projenin içinde çizilidir: Sistem sekmesinde kalem düğmesine bas, ölçüleri değiştir, Dışa aktar ile 3B yazıcı için al.

## Devre

```devre
n = nano
isik = ldr
r1 = direnc 10k
r2 = direnc 220
lamba = led renk=sari

n.5V > isik.1
isik.2 > [n.A0, r1.1]
r1.2 > n.GND
n.9 > r2 > lamba > n.GND
```

## Kod

```cpp
void setup() {
  pinMode(9, OUTPUT);
}

void loop() {
  int isik = analogRead(A0);
  digitalWrite(9, isik < 300 ? HIGH : LOW);
  delay(50);
}
```

## Senaryo

```senaryo
ayarla isik.isik 800
bekle 200ms
kontrol lamba sönük
ayarla isik.isik 2
bekle 200ms
kontrol lamba yanıyor
```

## Yerleşim

```pcb
kart 52x43
n 48.895,10.795 90
isik 31.75,1.27 90
r1 24.13,9.525 180
r2 36.195,39.37 180
lamba 6.35,40.005 270
```

## Sistem

```sistem
govde kutu
govde kapak konum=0,0,23.1 kapak=evet saydam=0.25
pcb @ kutu 0,0,7
```

## Gövdeler

```sekil kutu
# Karta göre kutu
kart_en = 52
kart_boy = 43
kart_ust = 12.1 # Kartın altından en yüksek parçaya
bosluk = 2 # Kartın çevresinde kalan boşluk
duvar = 2
ayak_h = 5 # Kartın altında kalan boşluk
ic_en = kart_en+2*bosluk
ic_boy = kart_boy+2*bosluk
yuk = duvar+ayak_h+kart_ust+4
z0 = duvar+ayak_h-yuk/2 # Kartın altı, duvarın ortasından

kutu ic_en+2*duvar,ic_boy+2*duvar,yuk yuvarla=duvar+1 kalinlik=duvar acik=ust
kutu 4,4,ayak_h @ 0,0,duvar tekrar=2x2 ara=kart_en-4,kart_boy-4
pencere 9,8 yuvarla=1 yuz=sag @ 0.54,z0+8.1 # USB
izgara ic_en*0.5,min(yuk*0.4,16) tur=cizgi cap=2.4 yuz=on
```

```sekil kapak
kullan kutu
pay = 0.15 # Kapağın kenarlardan boşluğu
kutu ic_en+2*duvar,ic_boy+2*duvar,duvar yuvarla=duvar+1
kutu ic_en-2*pay,ic_boy-2*pay,3 yuvarla=1 kalinlik=1.6 acik=iki @ 0,0,-3
delik 12 derin=hepsi # Işık buradan girip çıkar
```
