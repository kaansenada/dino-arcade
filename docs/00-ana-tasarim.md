# Dino Arcade: ana tasarım

Üç oyunun ortak kararları burada. Oyuna özel kurallar kendi dokümanlarında.
Projenin adı "Dino Arcade" (karar verildi). "Karar verildi" yazanlar proje sahibinin onayladığı kararlardır. Açık konular 13. bölümde listelenir.

## 1. Amaç

İnternet kopunca Chrome'un dinozor oyunu yerine, aynı sadelikte üç oyundan birini seçip oynatmak.

**Hedefler**
- Sayfa anında açılır, internetsiz çalışır.
- Oyunların bölümü ve finali yoktur, oyun yalnızca oyuncunun hatasıyla biter. Skorun üst sınırı yoktur.
- Orijinal dinozor oyununun sade havası korunur.

**Kapsam dışı (ilk sürüm)**
- Çevrimiçi skor tablosu, hesap, veri toplama
- Ses, ayarlar ekranı, karakter seçimi
- Mobil Chrome (eklenti desteklemiyor), gizli pencere

**Şu olursa başarısız sayılır**
- Kullanıcının gitmek istediği adres kaybolursa
- Oyun internet varken araya girerse
- Oyuncu şanssızlık yüzünden, kaçınılmaz biçimde kaybederse

## 2. Yaklaşım

| Seçenek | Artısı | Eksisi |
|---|---|---|
| **Sade JavaScript + ortak çekirdek (seçilen)** | Küçük, bağımlılıksız, yeni oyun eklemek kolay | Fiziği kendimiz yazarız |
| Hazır oyun motoru (Phaser gibi) | Fizik ve çarpışma hazır | Bu kadar basit oyunlar için büyük |
| Üç ayrı proje, sonra birleştirme | Tam bağımsız çalışma | Tuş, skor ve ekran kodu üç kez yazılır |

Boyut hedefi: tüm eklenti 200 KB altında.

## 3. Kullanıcı akışı

```
internet yok hatası -> MENÜ -> OYUN <-> DURAKLATMA
                        ^        |          |
                        |        v          |
                        +--- OYUN BİTTİ     |
                        +-------------------+
```

- **Menü (karar verildi):** Yan yana üç kart; her kartta karakter çizimi, oyun adı ve rekor. Son oynanan oyun seçili gelir. A/D veya oklar seçimi değiştirir, Space başlatır, 1/2/3 doğrudan açar. Fareyle tıklama da çalışır.
- **Oyun bitti (karar verildi):** Oyun arkada donar, ortada çerçeveli bir kutu çıkar: "Oyun bitti", büyük skor, "Rekora N kaldı" (rekor kırıldıysa "Yeni rekor"), "Space tekrar, Esc menü".
- Yanlışlıkla geçmemek için kutu çıkınca ilk 0,5 saniye tuş kabul edilmez (karar verildi).
- **Duraklatma (karar verildi):** P veya Esc. Sekme ya da pencere odağı kaybolunca kendiliğinden duraklar. "Oyun bitti" ile aynı kutu kullanılır: "Duraklatıldı", "Space devam, Esc menü". Devam edince her sayı 0,5 saniye olmak üzere 3-2-1 geri sayım yapılır, oyun ondan sonra başlar.

```
           İnternet yok

  +========+ +--------+ +--------+
  | çizim  | | çizim  | | çizim  |
  |1 Yılan | |2 Yarış | |3 Tırman|
  | 00310  | | 01280  | | 04200  |
  +========+ +--------+ +--------+
     A/D seç, Space başlat
```

## 4. Görsel tema

- Tek renk piksel çizim. Gri tonu yalnızca ikincil öğelerde (zemin, geçmiş skor) kullanılır.
- `prefers-color-scheme` ile kendiliğinden değişir. Palet **(karar verildi)**:

| | Zemin | Ana renk | İkincil |
|---|---|---|---|
| Açık | `#ffffff` | `#535353` | `#b0b0b0` |
| Koyu | `#202124` | `#d0d0d0` | `#6b6b6b` |

- Yazı: sistemin monospace fontu.
- Resim dosyası yok. Şekiller kodda piksel haritası olarak tutulur (`"..##.."` gibi satırlar).

**Ana karakter:** Üç oyunda da dinozor. Karakter tasarımlarını proje sahibi verecek. Gelene kadar yerlerinde boş kutu (yer tutucu) kullanılır, agent kendisi karakter tasarlamaz. Chrome'un T-Rex'i kopyalanmaz.

Temel kareler (16x16): duruş, koşu 1, koşu 2, zıplama, çarpma. Oyuna özel görünümler (kuşbakışı, sürüdeki küçük dinolar) oyunun kendi klasöründedir.

## 5. Ekran ve HUD

- Mantıksal tuval **320x432**: üstte 32 px HUD, altta **320x400** oyun alanı.
- Pencereye sığan en büyük tam kata ölçeklenir (en az 1x), pikseller keskin kalır. Hesap ekranın fiziksel pikseliyle yapılır, böylece Windows'ta %125 ölçekte oyun küçük kalmaz.
- Oyunlar yalnızca kendi oyun alanını çizer, HUD'a dokunmaz.
- **Tam pencere (karar verildi):** Bir oyun `meta.view` ile kendi alan boyunu ve tam pencere istediğini bildirebilir. Yalnızca Yarış kullanır (720x320, bkz. `02-yaris.md`). HUD o zaman pencerenin üst kenarında durur. Ölçek, 20 px'lik blok ekranda tam piksele denk gelecek şekilde seçilir. Menü, Yılan ve Tırman sabit alanda kalır.

```
+--------------------------------+
|                R 00310   00120 |  <- HUD (karar verildi)
|                                |     sağ üstte tek satır, çizgi yok,
|                                |     rekor ikincil renkte
|                                |
|          oyun alanı            |
|                                |
+--------------------------------+
```

İnternet gelince HUD'un boş duran sol tarafında "Bağlantı geldi" yazısı belirir:

```
| Bağlantı geldi  R 00310  00120 |
```

- Skor en az 5 hane gösterilir, büyürse genişler.
- **Rekor anı (karar verildi):** Rekor geçildiği an yalnızca skor 1,5 saniye yanıp söner, yazı veya konfeti çıkmaz. Her oyunda bir kez olur, oyun durmaz. İlk oyunda (rekor 0 iken) kutlama yoktur.
- Kısa bildirimler ("Kombo +25" gibi) HUD'un altında 1 saniye görünür.

## 6. Kontroller

| Eylem | Tuşlar |
|---|---|
| `left` / `right` | A, D, sol ve sağ ok |
| `up` / `down` | W, S, yukarı ve aşağı ok |
| `action` | Space |
| Duraklat | P, Esc |

- Klavye dilinden etkilenmemek için `event.key` değil `event.code` kullanılır.
- Oyun tuşlarında sayfanın kayması engellenir.

## 7. Skor kaydı

- `localStorage` kullanılır, ek izin gerekmez: `rekor.<oyunId>` ve `sonOyun`.
- Okuma ve yazma try/catch içindedir. Kayıt çalışmazsa oyun yine oynanır.
- Rekor oyun bitince, menüye çıkınca ve sayfa kapanırken kaydedilir.

## 8. Eklenti davranışı

Chrome, eklentilerin kendi hata sayfasına müdahalesine izin vermez. Bu yüzden hata yakalanır ve sekme eklentinin sayfasına geçirilir.

- Manifest V3, tek izin: `webNavigation`. Chrome kurulumda tarama geçmişi uyarısı gösterebilir.
- **Ne zaman çıkar (karar verildi):** Chrome'un kendi dinozor oyunu hangi durumda çıkıyorsa o durumda. Yani hem bilgisayar hiçbir ağa bağlı değilken hem de ağ bağlı ama internet yokken.
- `chrome.webNavigation.onErrorOccurred` dinlenir. Şu koşulların **hepsi** sağlanırsa `chrome.tabs.update` ile oyun sayfası açılır:
  - `error === "net::ERR_INTERNET_DISCONNECTED"` **veya** `error === "net::ERR_NAME_NOT_RESOLVED"` ve bağlantı denetimi başarısız
  - `frameId === 0` (sayfanın kendisi, içindeki çerçeve değil)
  - adres `http` veya `https`
- Arka plandaki sekmeler de dahildir, Chrome'un oyunu orada da çıkar (karar verildi).
- **Bağlantı denetimi (öneri):** Yanlış yazılan adres de `ERR_NAME_NOT_RESOLVED` verir. Ayırmak için bilinen bir adrese küçük bir istek atılır. İstek başarılıysa internet vardır, oyun açılmaz. İstekte gidilmek istenen adres veya kullanıcı verisi bulunmaz. Chrome'un kendi denetiminin sonucu eklentilere açık olmadığı için bu yaklaşık bir eşdeğerdir; 1. adımda gerçek kesintiyle denendi ve çalıştı. İstek aynı anda iki adrese gider (`www.gstatic.com/generate_204` ve `cp.cloudflare.com/generate_204`), biri yanıt verirse internet vardır. 3 saniyede yanıt gelmezse yok sayılır.
- Denetim sürerken kullanıcı başka bir adrese giderse oyun açılmaz. Chrome kendi hata sayfasını yaklaşık 1 saniye sonra kendiliğinden yeniler, bu yenileme denetimi iptal etmez.
- Gidilmek istenen adres `?target=` ile taşınır, dışarı gönderilmez. Sayfa, dönmeden önce adresin `http/https` olduğunu tekrar denetler.
- Oyun sayfası `web_accessible_resources` içine eklenmez, siteler onu açamaz.
- **Bağlantı uyarısı (karar verildi):** `online` olayında HUD'un sol üstünde altı çizili "Bağlantı geldi" yazısı çıkar, tıklanınca siteye dönülür. Oyun kesilmez, oyun başlatılmış sekmede kendiliğinden yönlendirme yapılmaz. Yeniden koparsa yazı gizlenir.
- **Oyun başlatılmamış sekmeler (karar verildi):** O sekmede hiç oyun başlatılmadıysa, internet gelince sayfa kendiliğinden gidilmek istenen adrese döner. Bir kez oyun başlatıldıysa, menüye dönülmüş olsa bile yalnızca "Bağlantı geldi" yazısı çıkar.
- **İnternetin geldiğini anlama (öneri):** `online` olayı yalnızca ağa bağlanıldığını gösterir. Bu yüzden yukarıdaki bağlantı denetimi başarılı olunca internet gelmiş sayılır. Denetim, dönülecek adres varken sayfa açılınca, `online` olayında ve 15 saniyede bir yapılır.
- Oyun bitince skor kutusuna "Enter: siteye dön" satırı eklenir. Enter oyun sürerken çalışmaz. Dönülecek adres yoksa uyarı da satır da görünmez.
- **Araç çubuğu düğmesi (karar verildi):** Düğme, internet varken de menüyü yeni sekmede açar. Ek izin gerekmez. Dönülecek adres olmadığı için bağlantı denetimi yapılmaz ve "Bağlantı geldi" çıkmaz. Yalnızca kullanıcı tıklayınca açıldığı için "internet varken araya girmez" kuralı bozulmaz. İkon gelene kadar Chrome adın baş harfini gösterir.

**Bilinen sınır:** Yarıda kalan form gönderimi geri gelmez, yalnızca adres açılır.

## 9. Kod yapısı

```
manifest.json
background.js            hata yakalama ve yönlendirme
index.html
package.json             "type": "module", bağımlılık yok
src/
  main.js                ekranlar arası geçiş
  core/                  döngü, tuşlar, skor, HUD, tema, dino, rng
  strings.js             tüm Türkçe metinler
  games/
    index.js             oyun kayıt listesi
    snake/  race/  climb/
test/
docs/
```

### Oyun arayüzü

Java'daki bir `Game` arayüzünün karşılığı. Her oyun bunu sağlar:

```js
export const meta = { id: "snake", title: "Yılan" };
// Tam pencere isteyen oyun ekler: view: { width: 720, height: 320, fill: true }

export class SnakeGame {
  // rng(): 0-1 arası sayı. notify(metin): HUD bildirimi.
  constructor({ rng, notify }) {}

  update(dt, input) {}   // dt her zaman 1/60 saniye
  draw(g, theme) {}      // g: oyun alanına ayarlı canvas 2D context (varsayılan 320x400)
                         // tam pencerede g.view: alan dışında kalan, doldurulacak kenarlar
  get score() {}         // tam sayı, asla azalmaz
  get isOver() {}
}
```

- `input.isDown(eylem)`: basılı mı. `input.wasPressed(eylem)`: bu adımda mı basıldı.
- Çekirdek sabit 1/60 saniyelik adımlarla çalışır, böylece ekran yenileme hızı oyunu etkilemez. Uzun duraklamada en fazla 0,1 saniye telafi edilir.
- Oyunlar `Math.random`, `localStorage`, `document` veya `chrome` kullanmaz. Böylece testte aynı tohumla aynı oyun kurulur.
- Yeniden başlatma yeni bir nesne oluşturur.

## 10. Ortak zorluk ilkesi

- Hız artar, sonra zorlu ama oynanabilir bir tavanda sabitlenir.
- Tavandan sonra farkı riskli ve iyi oynayana verilen ek puan yaratır.
- Üretilen her durumdan bir çıkış yolu olmalıdır, bu testle denetlenir.
- Oyun dokümanlarındaki sayılar başlangıç değeridir. Oynayarak ayarlanır ve her oyunun `config.js` dosyasında toplanır.

## 11. Geliştirme ve test

- Oyunlar eklenti yüklemeden, yerel bir sunucuda `index.html` açılarak denenir (`node tools/serve.js`, adres `http://localhost:5173`). Dosyaya çift tıklamak yetmez, JavaScript modülleri `file://` üzerinden çalışmaz.
- `index.html?game=snake` doğrudan oyunu açar.
- Kurallar `node --test` ile test edilir.
- Eklenti denemesi: `chrome://extensions` > Geliştirici modu > Paketlenmemiş öğe yükle, sonra bilgisayarın internetini kapat. DevTools'un "Offline" seçeneği aynı şey olmayabilir, son denemeyi gerçek kesintiyle yap.
- `npm run package`, commit edilmiş dosyalardan `dino-arcade.zip` üretir. İçinde yalnızca eklentinin çalışması için gerekenler ve lisans bulunur.

## 12. Yapım sırası

Önce üç oyunun taslağı boş kutularla yapılır, karakter ve çizim seçimleri oyunlar oynandıkça eklenir (karar verildi).

Her adım ayrı branch ve ayrı Claude Code oturumu. Her adımın sonunda çalışan bir eklenti olur.

| # | Adım | Bitti sayılması için |
|---|---|---|
| 1 | İskelet (tamamlandı, gerçek kesintiyle denendi) | İnternet kapalıyken menü açılır, deneme oyunu oynanır, rekor saklanır, bağlantı gelince siteye dönülür |
| 2 | Yılan (oynanabilir, çizimler bekleniyor) | `01-yilan.md` kabul listesi |
| 3 | Yarış (oynanabilir, çizimler bekleniyor) | `02-yaris.md` kabul listesi |
| 4 | Tırman (oynanabilir, çizimler bekleniyor) | `03-tirman.md` kabul listesi |
| 5 | Rötuş (ikon dışında tamam) | Koyu mod, kutlama, ikon ve README tamam, üç oyun birlikte denendi |

Yeni oturum için örnek komut: `docs/00-ana-tasarim.md ve docs/01-yilan.md dosyalarını oku, 2. adımı yap.`

## 13. Açık kararlar

Agent bunlara kendisi karar vermez. Sırası gelince önerisini seçenekleriyle sunar, onay alınca dokümanı günceller.

**Ortak**
- [x] Renk paleti: gri tonlar (bkz. 4. bölüm)
- [x] Oyun hangi durumda çıksın: Chrome'un kendi oyunuyla aynı, arka plan sekmeleri dahil (bkz. 8. bölüm)
- [x] Ses: ilk sürümde yok
- [x] Projenin adı: Dino Arcade
- [x] Lisans: MIT
- [x] Yayın sırası: önce GitHub, oyunlar oturunca Chrome Web Mağazası
- [ ] Karakter ve nesne çizimleri: proje sahibi verecek
- [ ] Eklenti ikonu: ertelendi. Chrome ikon için PNG ister, bu yüzden resim dosyası yasağına istisna gerekir

**Oyunlar:** 01, 02 ve 03 numaralı dokümanlardaki kural, puan ve hız ayrıntılarının çoğu öneridir. Her oyuna başlamadan önce proje sahibiyle gözden geçirilir. Özellikle:
- [x] Yarış: gaz tuşu kalıyor, 15 puan için dalga boyunca basılı tutulur
- [x] Yarış: kıl payı +5 kalıyor
- [x] Tırman: kombo puanı atlanan katın karesi, yeni kat 10 puan
- [x] Tırman: önce uzun ve sağlam platformlar, yükseldikçe kısalan, hareketli ve kırılan platformlar. Yaylı yok
