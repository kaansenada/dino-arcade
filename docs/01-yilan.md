# Yılan

Önce `00-ana-tasarim.md`. Klasör: `src/games/snake/`, id: `snake`.

> Durum: kurallar proje sahibiyle gözden geçirildi. **(öneri)** yazanlar başlangıç için kabul edildi, oynayarak ayarlanır. Karakter çizimlerini proje sahibi verecek.

## Fikir

Klasik yılan, ama yılan yerine tek sıra yürüyen küçük dinolardan oluşan bir sürü (karar verildi). Öndeki lider yönü belirler, diğerleri onun izinden gider. Her meyvede sürüye bir dino katılır. Oyun mantığı klasik yılanla aynıdır.

```
+--------------------+
|        *           |
|   ddddD            |   D lider  d sürüdeki dino
|   d                |   * meyve
|   d                |
+--------------------+
```

## Kurallar

- Alan **20x25 kare**, her kare 16 px.
- Başlangıç: ortada, 4 dino (her dino 1 kare), sağa doğru.
- Dört yön tuşuyla dönülür. Space kullanılmaz.
- Ters yöne dönülemez. Hızlı basışlar kaybolmasın diye en fazla 2 dönüş sıraya alınır.
- **Duvar yoktur (karar verildi):** Bir kenardan çıkan dino karşı kenardan girer. Sürünün geri kalanı onu izler.
- Oyun yalnızca lider kendi sürüsüne çarpınca biter.
- Kuyruğun o adımda boşaltacağı kareye girmek serbesttir (o adımda meyve yenmiyorsa).

## Meyve ve puan

| Olay | Puan | Etki |
|---|---|---|
| Meyve | 10 | Sürüye 1 dino katılır |
| Bonus meyve | 50, saniyede 7 azalır, en az 10 | Sürüyü büyütmez |
| Alanı doldurma | 500 | Sürü 4 dinoya iner, oyun sürer |

- Alanda her zaman 1 normal meyve bulunur, rastgele boş bir karede çıkar.
- Her 5 meyvede bir bonus meyve çıkar ve 6 saniye sonra kaybolur. Boş kare yoksa çıkmaz.
- Alanda aynı anda en fazla 1 bonus meyve olur. Yenisinin sırası gelirse eskisinin yerini alır.
- Normal meyve için boş kare kalmadıysa ve son karede bonus varsa, bonus silinir ve yerine normal meyve çıkar.
- **Alan dolunca:** Lider ve ardındaki 3 dino kalır, gerisi silinir. Hız ve skor korunur, yeni meyve çıkar. Skor bu sayede sınırsızdır.

## Zorluk

- Başlangıç: saniyede 7 kare.
- Her 5 meyvede +0,25.
- Tavan: saniyede 14 kare.

## Görünüm

- Her dino kendi yürüdüğü yöne bakar. Dönüşte her biri köşeye gelince döner, özel köşe çizimi gerekmez.
- Lider diğerlerinden kolayca ayırt edilir **(öneri)**. Meyveye 2 kare kala ağzı açılır.
- Dinolar karelerini neredeyse doldurur, aralarından geçilebilirmiş gibi görünmez **(öneri)**.
- Yeni dino sıranın sonuna katılır.
- Izgara çizilmez. Kenarlar geçilebilir olduğu için düz çerçeve yerine ikincil renkte kesik çizgili çerçeve kullanılır **(öneri)**.

## Kabul listesi

- [ ] Hızlı "yukarı, sola" basışı iki dönüş olarak işlenir
- [ ] Hızlı çift dönüşle bile sürü kendi üstüne ters dönemez
- [ ] Meyve hiçbir zaman sürünün üstünde çıkmaz
- [ ] Dört kenarın her birinden çıkan lider karşı kenardan girer, oyun bitmez
- [ ] Karşı kenardan girerken oradaki sürüye çarpmak oyunu bitirir
- [ ] Son boş karede bonus varken normal meyve onun yerine çıkar
- [ ] Boşalan kuyruk karesine girmek öldürmez
- [ ] Alan dolunca oyun bitmez, skor korunur (testte küçük alanla denenir)
- [ ] Hız tavanı aşılmaz
