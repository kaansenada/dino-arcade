# Yarış

Önce `00-ana-tasarim.md`. Klasör: `src/games/race/`, id: `race`.

> Durum: oynanabilir. Dino boş kutu, engeller düz bloktur; koşu kareleri ve engel çeşitleri çizimlerle eklenecek. Kurallar proje sahibiyle gözden geçirildi. **(öneri)** yazanlar başlangıç için kabul edildi, oynayarak ayarlanır. Karakter çizimlerini proje sahibi verecek.

## Fikir

Eski "Tetris çakması" el konsollarındaki araba oyunu. Araba yerine dino koşar, karşıdan gelenlerden şerit değiştirerek kaçar. Chrome'un kendi oyunu gibi yatay akar ve tüm pencereyi kaplar (karar verildi).

```
+--------------------------------------------+
|                              R 00310 00120 |
|== == == == == == == == == == == == == == ==|  duvar
|                 ####                       |
|                 ####                       |  karşıdan gelen
|--                                          |
|  dddd                                      |  d: dino, sağa koşar
|  dddd                                      |
|                                  ####      |
|                                  ####      |
|== == == == == == == == == == == == == == ==|  duvar
+--------------------------------------------+
```

## Kurallar

- Alan **36 sütun x 16 satır**, her blok 20 mantıksal px (720x320). Hareket bloktan bloğa atlar, akıcı kaydırma yapılmaz. Eski konsol hissi buradan gelir.
- Satırlar: 1 boşluk, 1 duvar, 3 şerit x 4 satır, 1 duvar, 1 boşluk.
- Dino ve engeller 4 sütun x 3 satır. Dino soldan 3-6. sütunlarda durur, engeller sağdan gelir.
- **Tam ekran (karar verildi):** Alan pencereye sığan en büyük boya ölçeklenir. Artan yer yolun ve zeminin devamıyla doldurulur, boş kenar kalmaz. Artan genişlik dinonun arkasına eklenir. Engeller her pencerede dinonun 30 sütun önünde görünür, büyük ekran avantaj sağlamaz.
- W/S her basışta bir şerit kaydırır, basılı tutmak tekrarlamaz.
- **Gaz (karar verildi):** D veya Space basılıyken hız 1,3 katına çıkar.
- A kullanılmaz.
- Dolu şeride girmek veya engele çarpmak oyunu bitirir. Kenar şeritte dışarı doğru basmak etkisizdir.

## Engeller

- Engeller dalga halinde gelir. Her dalga 1 veya 2 şeridi kapatır, **en az bir şerit her zaman açıktır**.
- İki dalga arasındaki boş sütun: `ceil(4 + 0.35 * hız)`, başlangıç hızında 8. Hız arttıkça aralık açılır, böylece tepki süresi korunur.
- Aynı şerit art arda en fazla 3 dalgada tek açık şerit olabilir.
- Başta tek şeritli dalgalar ağırlıktadır. İki şeritli dalga oranı 100 dalgada %30'dan %70'e çıkar ve orada kalır.

## Puan

| Olay | Puan |
|---|---|
| Dalga geçme | 10 |
| Dalga geçme, dalga boyunca gaz basılıyken | 15 |
| Kıl payı | +5 |

**Gaz puanı:** 15 puan için gaz, bir önceki dalga geçildiği andan bu dalga geçilene kadar hiç bırakılmamalıdır. İlk dalgada oyunun 1. saniyesinden itibaren sayılır, oyuncunun gaza basmaya vakti olur (karar verildi). Yoksa dalga 10 puandır. Böylece son anda kısa bir basışla risksiz puan alınamaz.

**Kıl payı (karar verildi):** Oyuncunun bulunduğu şeritteki engel 3 sütun veya daha yakınken şerit değiştirip kurtulması. Her dalgada en fazla bir kez sayılır. Uzaklık, dino ile engel arasındaki boş sütun sayısıdır; puan, o dalganın açık şeridine geçildiği anda verilir. HUD'un altında "Kıl payı +5" bildirimi çıkar **(öneri)**.

## Zorluk

- Başlangıç: saniyede 10 sütun (karar verildi).
- Her dalgada +0,05: hız basamaksız, azar azar artar (karar verildi). Tavana 200. dalgada ulaşılır.
- Tavan: saniyede 20 sütun (gazla 26). Engeller uzaktan göründüğü için kolay gelirse oynayarak artırılır.

## Görünüm

- Her şey kare bloklardan oluşur, bloklar arasında 1-2 px boşluk kalır.
- Duvar blokları aralıklıdır ve hızla birlikte akar, hız hissini bu verir.
- Dino kuşbakışı çizilir ve sağa bakar, iki kareli koşusu vardır.
- Engeller: kaya, kütük, karşıdan gelen başka bir dino. Yalnızca görünüşleri farklıdır.
- Çarpınca dino 3 kez yanıp söner, sonra oyun biter.

## Kabul listesi

- [x] 10.000 dalgalık üretimde her dalgada açık şerit var ve aralık kuralı tutuyor
- [x] Tavan hızda gazla bile iki şerit değiştirmek için en az 0,25 saniye var
- [x] Tuşu basılı tutmak tek şerit kaydırır
- [x] Kıl payı aynı dalgada iki kez sayılmaz
- [x] Gaz dalga boyunca basılı değilse dalga 10 puan verir, basılıysa 15
- [x] Yan şeritteki engele kayınca çarpışma algılanır
- [x] Yüksek hızda engelin içinden geçilmez
- [x] Dar, geniş ve çok geniş pencerede ekran dolar, engeller aynı uzaklıkta belirir
