# Dino Arcade

İnternet kopunca Chrome'un dinozor sayfası yerine üç küçük oyun sunan bir Chrome eklentisi. Bağlantı gelince gitmek istediğin siteye dönebilirsin.

Claude Code kullanarak agent yönetimi, token optimizasyonu gibi konularda pratik yapmak, model hatalarını ölçmek ve biraz da eğlenmek için yaptığım basit bir çalışma.

İnternet varken de oynayabilirsin: araç çubuğundaki Dino Arcade düğmesine tıklayınca oyun menüsü yeni sekmede açılır.

## Oyunlar

- **Yılan:** Tek sıra yürüyen dino sürüsünü yönet, meyve topla. Her meyvede sürü uzar. Kenardan çıkan karşı kenardan girer, oyun lider kendi sürüsüne çarpınca biter.
- **Yarış:** Üç şeritli yolda karşıdan gelen engellerden kaç. Gaz ve kıl payı geçişler ek puan verir.
- **Tırman:** Platformdan platforma zıplayarak yüksel. Ne kadar hızlı koşarsan o kadar yükseğe zıplarsın. Ekranın altına düşünce oyun biter.

## Kurulum

Eklenti henüz Chrome Web Mağazası'nda değil, elle yüklenir:

1. [Son sürüm sayfasından](https://github.com/kaansenada/dino-arcade/releases/latest) `dino-arcade.zip` dosyasını indir.
2. ZIP'i kalıcı bir klasöre çıkar, örneğin Belgeler içinde `dino-arcade`. Chrome eklentiyi bu klasörden çalıştırır, sonradan silme veya taşıma.
3. Chrome'da adres çubuğuna `chrome://extensions` yaz ve Enter'a bas.
4. Sağ üstteki **Geliştirici modu**'nu aç.
5. **Paketlenmemiş öğe yükle**'ye bas ve içinde `manifest.json` olan klasörü seç.
6. Araç çubuğundaki yapboz simgesine tıkla, Dino Arcade'in yanındaki raptiyeye basarak düğmeyi sabitle. İkon henüz olmadığı için düğmede "D" harfi görünür.

İstersen sürüm dosyası yerine bu depoyu indirip aynı şekilde yükleyebilirsin.

### Çalıştığını dene

1. Araç çubuğundaki Dino Arcade düğmesine tıkla. Oyun menüsü yeni sekmede açılmalı.
2. Bilgisayarın internetini kes ve bir site aç. Chrome'un dinozor sayfası yerine oyun menüsü gelmeli.

### Güncelleme

1. Yeni `dino-arcade.zip` dosyasını indir ve aynı klasörün üzerine çıkar.
2. `chrome://extensions` sayfasında Dino Arcade'in yenile düğmesine bas.

Klasörün yolu aynı kalmalı. Chrome, paketlenmemiş eklentinin kimliğini klasör yolundan türetir. Yol değişirse eklenti yeni sayılır ve rekorlar sıfırdan başlar.

### Kaldırma

`chrome://extensions` sayfasında Dino Arcade için **Kaldır**'a bas. Rekorlar da silinir.

### Sorun olursa

- **Manifest bulunamadı hatası:** Yanlış klasör seçilmiş. İçinde doğrudan `manifest.json` olan klasörü seç, bir alt klasörde olabilir.
- **Eklenti kayboldu veya çalışmıyor:** Klasör taşınmış ya da silinmiş olabilir. Klasörü eski yerine koy veya eklentiyi yeniden yükle.
- **İnternet kesilince oyun açılmıyor:** `chrome://extensions` sayfasında eklentinin açık olduğunu denetle. Açtığın adres `http` veya `https` ile başlamalı. Eklenti gizli pencerede çalışmaz.

## Tuşlar

| Yer | Tuş | Etki |
|---|---|---|
| Menü | A / D veya sol / sağ ok | Oyun seç |
| Menü | Space | Seçili oyunu başlat |
| Menü | 1 / 2 / 3 veya fareyle tıklama | Yılan / Yarış / Tırman'ı doğrudan aç |
| Yılan | W A S D veya oklar | Dön |
| Yarış | W / S veya yukarı / aşağı ok | Şerit değiştir |
| Yarış | D, sağ ok veya Space (basılı) | Gaz |
| Tırman | A / D veya sol / sağ ok | Koş, havada yön ver |
| Tırman | Space, W veya yukarı ok | Zıpla, erken bırakınca kısa zıpla |
| Tırman | S veya aşağı ok | Alttaki platforma in, havada hızlı düş |
| Oyun | P veya Esc | Duraklat |
| Duraklatma | Space veya P | Devam et |
| Duraklatma | Esc | Menüye dön |
| Oyun bitti | Space / Esc | Tekrar oyna / menüye dön |
| Oyun bitti | Enter | Bağlantı geldiyse siteye dön |

## İzin ve gizlilik

**İzin:** Eklentinin tek izni `webNavigation`. Bir sayfanın internet yokluğundan açılamadığını anlamak ve o sekmede oyunu açmak için kullanılır. Bu izin gezinme olaylarını görmeyi sağladığı için Chrome kurulumda tarama geçmişiyle ilgili bir uyarı gösterebilir. Eklenti gezdiğin adresleri kaydetmez ve hiçbir yere göndermez. Açılamayan adres yalnızca oyun sayfasının kendi adresinde (`?target=`) taşınır.

**Bağlantı denetimi:** Eklenti yalnızca şu iki adrese, ikisine aynı anda istek atar:

- `https://www.gstatic.com/generate_204` (Google)
- `https://cp.cloudflare.com/generate_204` (Cloudflare)

İstek şu durumlarda atılır:

- Bir sitenin adı çözülemediğinde (`ERR_NAME_NOT_RESOLVED`). Yanlış yazılmış adresi internet kesintisinden ayırmak içindir.
- Dönülecek adresi olan bir oyun sayfası açıkken: sayfa açılınca, ağ bağlantısı geri gelince ve 15 saniyede bir. Siteye otomatik dönüş sırasında oyun başlatırsan bir kez daha. Chrome ağın olmadığını bildiriyorsa bu istekler atılmaz.

Araç çubuğundaki düğmeyle açılan sayfada dönülecek adres yoktur, bu yüzden o sayfa bağlantı denetimi yapmaz.

İsteklerde gitmek istediğin adres, skorlar, çerezler ve yönlendiren sayfa bilgisi bulunmaz. Her web isteğinde olduğu gibi karşı taraf IP adresini görebilir.

**Skorlar:** Rekorlar ve son oynanan oyun yalnızca tarayıcıda, `localStorage` içinde durur.

## Bilinen sınırlar

- Gizli pencere ve mobil Chrome kapsam dışıdır.
- Yarıda kalan form gönderimi geri gelmez, yalnızca adres yeniden açılır.
- Karakter çizimleri henüz yok, yerlerinde boş kutular var.

## Geliştirme

Node.js yeterli, bağımlılık olmadığı için `npm install` gerekmez.

| Komut | İş |
|---|---|
| `node tools/serve.js` | Oyunları eklenti yüklemeden `http://localhost:5173` adresinde sunar |
| `node --test` | Testleri çalıştırır |
| `npm run lint` | Yorum satırı kurallarını denetler |
| `npm run package` | Commit edilmiş dosyalardan `dino-arcade.zip` üretir |

Menüyü atlayıp bir oyunu doğrudan açmak için adrese `?game=snake`, `?game=race` veya `?game=climb` ekle.

Tasarım kararları `docs/00-ana-tasarim.md` dosyasında, oyun kuralları `docs/01-yilan.md`, `docs/02-yaris.md` ve `docs/03-tirman.md` dosyalarındadır.

## Lisans

MIT, bkz. `LICENSE`.
