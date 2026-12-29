# Tırman

Önce `00-ana-tasarim.md`. Klasör: `src/games/climb/`, id: `climb`.

> Durum: kurallar proje sahibiyle gözden geçirildi. **(öneri)** yazanlar başlangıç için kabul edildi, oynayarak ayarlanır. Karakter çizimlerini proje sahibi verecek.

## Fikir

Icy Tower tarzı sonsuz tırmanma. Mekanik esinlenmedir; isim, karakter ve görseller bize aittir.
Oyunun kalbi: **ne kadar hızlı koşarsan o kadar yükseğe zıplarsın.**

```
|        =====    |  42
|  ====           |  41
|      d  ======  |  40   d: dino
| =====           |  39
```

## Kontroller

| Tuş | Etki |
|---|---|
| A / D | Koşma, havada yön verme |
| Space veya W | Zıplama. Erken bırakınca zıplayış kısalır |
| S | Havada hızlı düşme, platformda alttakine inme |

Basılı tutulan zıplama tuşu, yere değince yeniden zıplatır.

## Fizik (başlangıç değerleri)

| Değer | |
|---|---|
| Katlar arası | 48 px |
| Yerçekimi | 1400 px/s², S basılıyken 2 katı |
| Yatay ivme | 900 px/s² |
| En yüksek yatay hız | 260 px/s |
| Zıplama hızı | `420 + 1.05 * yatayHız` px/s |

Bu değerlerle duran dino yaklaşık 63 px (1 kat), tam hızda koşan yaklaşık 170 px (3 kat) zıplar.

- **Duvar:** 120 px/s ve üstünde çarpınca yön ters döner, hızın %90'ı korunur. Daha yavaşsa durur.
- **Platformlar tek yönlüdür:** Alttan geçilir, yalnızca düşerken üstüne basılır.
- Tuş bırakılınca dino yerde hızla durur, havada hızının çoğunu korur.

## Kule

- Zemin (0. kat) tam genişliktedir. Her 100 katta bir de tam genişlikte dinlenme katı vardır.
- **Seviyeler (karar verildi):** Icy Tower mantığı. Oyun uzun ve sağlam platformlarla başlar. Yükseldikçe platformlar bir sınıra kadar kısalır, rastgele hareketli ve kırılan platformlar karışır. Yaylı platform yoktur. Aşağıdaki sayılar **(öneri)**:

| Katlar | Genişlik | Özel platformlar |
|---|---|---|
| 0-49 | 200 px'ten başlar | Yok, hepsi sağlam |
| 50-99 | Kısalmaya devam eder | Hareketli |
| 100-299 | Kısalmaya devam eder | Hareketli ve kırılan |
| 300 ve sonrası | 64 px'te sabit | Hareketli ve kırılan |

- Genişlik 0. kattan 300. kata kadar eşit adımlarla azalır. Özel platform oranı 50. katta %10'dan başlar, 300. katta %40'a çıkar ve orada kalır **(öneri)**.
- **Hareketli:** Yatayda saniyede 40 px ile gidip gelir, üstündeki dinoyu taşır **(öneri)**.
- **Kırılan:** İlk basıştan 0,6 saniye sonra düşer, 2 saniye sonra yerine yenisi gelir. Böylece yukarı yol kalıcı olarak kapanmaz **(öneri)**.
- İki özel platform art arda gelmez. Dinlenme katları her zaman sağlamdır **(öneri)**.
- **Ulaşılabilirlik:** Üst üste iki platformun yatay kenar aralığı en fazla 60 px olur. Hareketli platformda bu kural, hareketin her anı için geçerlidir. Kenardan, durarak zıplayan dino yaklaşık 78 px gidebildiği için her kat hızlanmadan da geçilebilir.
- Ekranın üstünde birkaç kat hazır tutulur, altta kalanlar silinir.
- Her 10 katta bir kat numarası yazar.

## Kamera ve bitiş

- Kamera yalnızca yukarı gider. Kendiliğinden kayma 5. kata ilk basışta veya ilk kombo puanı eklenince başlar, hangisi önce olursa (karar verildi). Böylece başlangıçta risksiz kombo toplanamaz.
- Sonra saniyede 30 px ile kayar, her 20 saniyede +5, tavan 80 px/s.
- **Dinlenme katı (karar verildi):** Dino her 100. kata ilk kez bastığında kendiliğinden kayma durur ve dino başka bir kata basana kadar başlamaz. Süre sınırı yoktur. Aynı kata geri düşmek kaymayı başlatmaz. Kayma hızının artış sayacı da bu sırada durur, kayma kaldığı hızdan sürer. Kombo süresi işlemeye devam eder.
- Dino ekranın üst %40'ına girerse kamera onu yakalar.
- Dino ekranın altına düşünce oyun biter.

## Puan

- Ulaşılan her yeni en yüksek kat: 10 puan. Aşağı inip çıkmak puan vermez.
- **Kombo (karar verildi):** Art arda, her biri en az 2 kat yükselten zıplayışlar.
  - 2 kattan az yükselmek, aşağı inmek veya iki iniş arasında 3 saniye geçmesi komboyu bitirir.
  - En az 2 zıplayışlık kombo bitince `atlananKat²` puan eklenir. Örnek: toplam 5 kat, 25 puan.
  - Kombo sürerken oyun biterse puanı yine eklenir.
  - Kombo süresi, dinonun üstünde küçülen ince bir çubukla gösterilir.

## Görünüm

- Dino için ortak kareler kullanılır: duruş, koşu, zıplama. Yüksek hızda arkasında birkaç piksel iz kalır.
- Platformlar düz çizgi ve birkaç taş pikselidir. Kat temaları yoktur, sadelik korunur.

## Kabul listesi

- [x] 10.000 katlık üretimde yatay aralık hiçbir yerde 60 px'i aşmıyor, hareketli platformların uç konumları dahil
- [x] 50. kattan önce özel platform yok, hiçbir yerde iki özel platform art arda gelmiyor
- [x] Kırılan platform düşüyor ve süresi dolunca geri geliyor
- [x] Testte duran dino 1 kat çıkabiliyor, tam hızda koşan 3 kat çıkabiliyor
- [x] Hızlı düşüşte platformun içinden geçilmiyor
- [x] Aynı kata tekrar basmak puan vermiyor
- [x] Kombo puanı bir kez ekleniyor, oyun biterken kaybolmuyor
- [x] Kamera hiç aşağı inmiyor ve hız tavanı aşılmıyor
- [x] 100. katta kayma duruyor, yerinde zıplayınca başlamıyor, başka kata basınca aynı hızla sürüyor
- [ ] Elle deneme: hızlanma, duvardan sekme ve kombo akıcı hissettiriyor
