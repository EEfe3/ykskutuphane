# YKS Sanal Kütüphanem (iPad Lokal PWA)

iPad'de App Store yayını gerektirmeden, doğrudan **Safari → Ana Ekrana Ekle** ile uygulama gibi açılan, tüm verileri yalnızca tabletin kendi hafızasında (`IndexedDB`) saklayan ve internetsiz (offline) çalışabilen YKS kitap & koç takip kütüphanesi.

## Özellikler

- **Yatay iPad İçin Master-Detail Tasarım:** Solda TYT / AYT / Deneme kaynakların, ortada seçili kitabın içindekiler ve ilerleme çubukları, sağda seçili konunun doğru/yanlış/net kayıt paneli.
- **Koyu ve Açık Tema:** İstediğin zaman tek tuşla koyu veya Apple Books tarzı açık temaya geçiş.
- **3 Yöntemle İçindekiler Ekleme:**
  1. **Elle Ekleme & Hızlı Seri Üretici:** Tek tek konu ekle veya `Deneme 1..15` gibi serileri otomatik oluştur.
  2. **Metin Yapıştır (Toplu):** İçindekiler metnini yapıştır; sayfa numaralarını ve noktaları (`.... 42`) otomatik temizle.
  3. **Fotoğraftan Aktar (OCR):** Sayfanın fotoğrafını seçip tarayıcı içi Türkçe OCR (`Tesseract.js`) ile metni oku (ilk kullanımda dil modeli için internet gerekir; çevrimdışıysan iPad'in Canlı Metin özelliğiyle kopyalayıp 2. sekmeye yapıştırabilirsin).
- **Durum + Başarı Takibi:** Her konu için `Başlanmadı`, `Devam ediyor`, `Tamamlandı`, `Tekrar edilmeli` durumları ve Test bazlı `Doğru / Yanlış / Boş / Net` kayıtları.
- **Koç Takip Raporu:** Seçili tarih aralığına göre WhatsApp'a kopyalanabilir özet metin veya Yazdır/PDF çıktısı.
- **Lokal Yedekleme:** Tek tuşla `.json` yedeği indirip iPad Dosyalar / iCloud Drive'a kaydetme ve geri yükleme.

---

## iPad'e Nasıl Kurulur?

> **Not:** iPadOS'ta "Ana Ekrana Ekle" ve çevrimdışı önbellek özelliğinin çalışması için uygulamanın bir web adresinden (`https://` veya yerel ağda `http://`) açılması gerekir. Verilerin yine de hiçbir sunucuya gönderilmez; sadece senin iPad'inde saklanır.

### Yöntem 1: Ücretsiz Statik Yayın (En Pratik Yol — Her Yerden Açılır)
1. Bu klasörü (**Netlify Drop**, **Cloudflare Pages** veya **GitHub Pages** gibi ücretsiz bir statik barındırmaya) yükle.
2. Oluşan adresi iPad'de **Safari** ile aç.
3. Sağ üstteki **Paylaş** simgesine dokun → **Ana Ekrana Ekle** de.
4. Artık iPad ana ekranından uygulama gibi açabilir, internetin olmasa bile kullanabilirsin.

### Yöntem 2: Bilgisayarından Yerel Wi-Fi Üzerinden Test Etme
Linux bilgisayarında bu klasörün içinde şu komutu çalıştır:
```bash
python3 -m http.server 8080
```
Ardından aynı Wi-Fi'daki iPad'in Safari tarayıcısından `http://<bilgisayarinin-yerel-ip-adresi>:8080` adresini açabilirsin.
