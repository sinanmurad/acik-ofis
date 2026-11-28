# Açık Ofis

Yapay zekayı bedava ve doğru kullanmak için Türkçe rehber. Kullanıcı ne yapmak istediğini seçer, birkaç soruyu cevaplar, site ona hazır isteği (prompt) ve ücretsiz aracı verir. Para ile satılan yöntemlerin gerçeği kaynaklarıyla yazar.

Site: https://sinanmurad.github.io/acik-ofis/

## Yapı
- `index.html`: tüm site. Sunucu ve API yok; istekler tarayıcıda şablondan üretilir.
- İçerik `index.html` içindeki `CATS`, `REALITY`, `LOG` ve `S` (kaynaklar) dizilerindedir. Güncellemek için sadece bu dizileri düzenle.
- İlerleme ziyaretçinin kendi tarayıcısında (localStorage) tutulur.

## İstek/şikayet formu (isteğe bağlı)
1. `geri-bildirim.sql` dosyasını Supabase SQL Editor'da çalıştır.
2. `index.html` içindeki `CONFIG`'e proje URL'sini ve anon (publishable) anahtarı yaz.
Ayar yoksa form mesajı kopyalar ve Instagram DM'ine yönlendirir.
