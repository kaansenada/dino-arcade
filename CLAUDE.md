# Dino Arcade: agent rehberi

İnternet kopunca Chrome'un dinozor sayfası yerine 3 küçük oyun sunan Chrome eklentisi.

## Hangi dokümanı okumalısın?

Önce her zaman `docs/00-ana-tasarim.md`. Sonra yalnızca üzerinde çalıştığın oyunun dokümanı:

| İş | Ek doküman |
|---|---|
| İskelet, menü, HUD, skor, eklenti kısmı | yok |
| Yılan | `docs/01-yilan.md` |
| Yarış | `docs/02-yaris.md` |
| Tırman | `docs/03-tirman.md` |

Diğer oyunların dokümanlarını okuma, gerekmez.

## Kurallar

- Açık bir tasarım kararını tek başına verme. Önerini seçenekleriyle sun, onay bekle. Açık kararlar ana dokümanın 13. bölümündedir.
- Karakter tasarlama. Çizimleri proje sahibi verecek, gelene kadar boş kutu kullan.
- Bir oyun üzerinde çalışırken yalnızca `src/games/<oyun>/`, `test/<oyun>.test.js`, `src/games/index.js` içindeki kendi kayıt satırın ve oyunun kendi dokümanı değişir.
- `src/core/` içinde değişiklik gerekiyorsa önce kullanıcıya nedenini söyle ve onay al.
- Yorum satırı yazma, adlar kendini anlatsın. Yalnızca silinirse hataya yol açacak, koddan anlaşılmayan bir neden varsa kendi satırında `// WHY: ...` kullan (İngilizce, en fazla 100 karakter, dosya başına en fazla 2). `npm run lint` ve `node --test` bunu denetler.
- Harici kütüphane, resim, font veya ses dosyası ekleme.
- Oyun kuralları çizimden ayrı durur ve `node --test` ile test edilir.
- Bir karar değişirse aynı commit'te ilgili dokümanı da güncelle.

## Çalışma şekli

- Şunlardan önce planını sun ve onay bekle: açık bir tasarım kararı, `src/core/` değişikliği, silme, push, birleştirme, sürüm yayınlama ve depo ayarları. Bunlar ya ortak kodu etkiler ya da zor geri alınır. İstenen işin geri alınabilir adımlarına onay beklemeden devam et.
- İşi ana konuşmada kendin yap. Subagent'ı yalnızca birbirinden bağımsız ve büyük parçalar için kullan, örneğin iki oyunda ayrı ayrı yapılacak kapsamlı işler. Birkaç dosyalık düzenleme, doküman yazımı ve kontrol ana konuşmada kalır, çünkü her subagent projeyi baştan okur.
- Subagent'a yalnızca kendi görevi için gerekenler verilir: ne yapacağı, hangi dosyalara dokunacağı, hangi dokümanı okuyacağı ve işin ne zaman bitmiş sayılacağı.
- Subagent'ın değişikliklerini okuyup testleri çalıştırarak kontrol et, küçük sorunları kendin düzelt.
