# TÜDAP v15 · Ortak arayüz ve çeviriciye erişim

## Hangi paket?

- Guncelleme, mevcut Next.js projesine uygulanır. Projeyi sonradan değiştirdiyseniz aşağıdaki dosyaları kendi sürümünüzle karşılaştırarak birleştirin.
- Tam, paylaştığınız TUDAP-main kaynaklarının bu güncellemeyle birleştirilmiş halidir. İki paketi birden uygulamanız gerekmez.
- Veritabanı, ortam değişkenleri, üyeler ve yüklediğiniz içerikler arşivlerde yer almaz. Bu değişiklikler için yeni bir veritabanı geçişi veya bağımlılık gerekmez.

## Uygulama

1. Mevcut sürümü yedekleyin veya ayrı bir Git dalı oluşturun. Önce deneme ortamını kullanın.
2. Guncelleme arşivindeki app, components, lib ve public dizinlerini ve kökteki proxy.ts dosyasını package.json ile aynı seviyeye, klasör yapısını koruyarak birleştirin. Mevcut dizinlerin tamamını silmeyin. Tam paket için TUDAP-main içinden çalışın.
   v13 kurulmuşsa components/home-edition klasöründen yalnızca examples.tsx, inquiries.ts ve related.ts dosyalarını kaldırabilirsiniz. Bu üç dosyayı v14 kullanmıyor.
3. Sunucunuzdaki ortam değişkenlerini ve mevcut PostgreSQL bağlantısını koruyun. Mevcut kurulumunuzda uyguladığınız adımları izleyin. Örnek yerel üretim derlemesi için Node.js 22 ve pnpm ile aşağıdaki komutları kullanabilirsiniz.

    pnpm install --frozen-lockfile
    pnpm exec next build --webpack
    pnpm start

4. Ana sayfa, blog yazısı, sözlük araması ve madde ayrıntısı, çeviricinin üç modu, ajanda ve mobil menüyü kontrol edin. Kendi deneme hesabınızla giriş, çıkış, kota ve özel çevriyazı kurallarını da kontrol edin.
5. Normal dağıtım sürecinizle yayımlayın. Geri almak için önceki Git sürümünü veya yedeği yeniden derleyip dağıtın.




## v15 değişiklikleri

- Türkçe ve İngilizce çevirici için geçerli TÜDAP oturumu gerekir. Menüdeki bağlantı ve doğrudan sayfa isteği aynı giriş akışını izler. Giriş veya kayıt sonrası dönüş adresi izin verilen site içi adreslerden seçilir.
- Her sorguda sunucu oturumu yeniden kontrol eder. Çevriyazı ve özel kurallar sunucuda çalışır. Üç sözcük sınırı, üyeler için dakikada 60 sorgu sınırı, yönetici ile moderatör istisnası korunur. Sözlük için hesap gerekmez.
- Son taslak ve sonuç tarayıcıda hesap bazında tutulur. Önceki sürümde hesapla ilişkilendirilmemiş taslaklar otomatik açılmaz. Gizlilik metni sorgu kayıtlarında tutulan alanlara göre güncellendi.
- Ana sayfanın menü ayarları paylaşılan üst ve alt menülere aktarılır. Giriş, kayıt, blog, ajanda, ekip, hakkında ve iletişim sayfaları aynı görsel dili kullanır. Yönetim ve bakım ekranları ayrı düzenlerini korur.
- Çeviricideki geliştirme uyarısı kaldırıldı. Hata bildirimindeki doğrulama çağrısı, sabit çevriyazılardaki önbellek yenileme çağrıları ve aynı değeri taşıyan yinelenmiş bir sözlük anahtarı düzeltildi. Çevriyazı kuralları değişmedi.

## Kurulum ve kontrol

Tüm uygulamayı yeniden derleyip sunucuda tek sürüm olarak dağıtın. Mevcut DATABASE_URL, BETTER_AUTH_SECRET ve BETTER_AUTH_URL ayarlarını koruyun. Google ile giriş yapılandırılmışsa mevcut Google değişkenlerini de koruyun. Önizleme statiktir. Kimlik bilgisi toplamaz. Asıl giriş ve kayıt formları bu paketteki Next.js uygulamasında çalışır.

Geçici PostgreSQL ve Better Auth ile 31 açık sayfa, iki çevirici adresi, üye ve misafir erişimi, oturum iptali, dönüş adresleri, üç çevriyazı modu, özel çevriyazı kuralları ve sorgu sınırı kontrol edildi. Gerçek Google hesabıyla giriş denenmedi. Projenin mevcut üretim derlemesi tip denetimini atlıyor. Ayrı tip denetiminde önceki sürümden kalan 28 hata var.

## v14 kuruluysa değişen ve yeni dosyalar

- app/actions/errors.ts
- app/actions/logs.ts
- app/actions/transcriptions.ts
- app/ajanda/page.tsx
- app/blog/page.tsx
- app/cevirici/page.tsx
- app/en/about/page.tsx
- app/en/contact/page.tsx
- app/en/page.tsx
- app/en/privacy-policy/page.tsx
- app/en/transcriber/page.tsx
- app/eren/page.tsx
- app/gizlilik-politikasi/page.tsx
- app/globals.css
- app/hakkinda/page.tsx
- app/iletisim/page.tsx
- app/keynote/verify/[id]/page.tsx
- app/layout.tsx
- app/sign-in/page.tsx
- app/sign-up/page.tsx
- app/sikca-sorulan-sorular/page.tsx
- app/takimimiz/page.tsx
- components/account-frame.tsx
- components/auth-form.tsx
- components/section-cover.tsx
- components/site-footer.tsx
- components/site-header.tsx
- components/transcriber-page.tsx
- lib/access-path.ts
- lib/turkish-to-ipa.ts
- proxy.ts

## Güncelleme paketinin tamamı

- app/actions/errors.ts
- app/actions/logs.ts
- app/actions/transcriptions.ts
- app/ajanda/page.tsx
- app/blog/[slug]/page.tsx
- app/blog/page.tsx
- app/cevirici/page.tsx
- app/en/about/page.tsx
- app/en/contact/page.tsx
- app/en/page.tsx
- app/en/privacy-policy/page.tsx
- app/en/transcriber/page.tsx
- app/eren/page.tsx
- app/gizlilik-politikasi/page.tsx
- app/globals.css
- app/hakkinda/page.tsx
- app/iletisim/page.tsx
- app/keynote/verify/[id]/page.tsx
- app/layout.tsx
- app/page.tsx
- app/sign-in/page.tsx
- app/sign-up/page.tsx
- app/sikca-sorulan-sorular/page.tsx
- app/takimimiz/page.tsx
- app/terim-sozlugu/[slug]/page.tsx
- app/terim-sozlugu/page.tsx
- components/account-frame.tsx
- components/auth-form.tsx
- components/home-edition/Three-LICENSE.txt
- components/home-edition/atlas.tsx
- components/home-edition/editorial.tsx
- components/home-edition/home.module.css
- components/home-edition/leaf.ts
- components/home-edition/model.ts
- components/home-edition/motion.ts
- components/home-edition/paper.css
- components/home-edition/reading.tsx
- components/home-edition/spotlight.tsx
- components/home-edition/three-camera.d.ts
- components/home-edition/three-camera.js
- components/section-cover.tsx
- components/site-footer.tsx
- components/site-header.tsx
- components/transcriber-page.tsx
- lib/access-path.ts
- lib/turkish-to-ipa.ts
- proxy.ts
- public/anasayfa/Instrument-Serif-OFL.txt
- public/anasayfa/bakis.webp
- public/anasayfa/bilim.webp
- public/anasayfa/edinim.webp
- public/anasayfa/gecit.webp
- public/anasayfa/hesap.webp
- public/anasayfa/instrument-serif-latin-400-italic.woff2
- public/anasayfa/instrument-serif-latin-400-normal.woff2
- public/anasayfa/instrument-serif-latin-ext-400-italic.woff2
- public/anasayfa/instrument-serif-latin-ext-400-normal.woff2
- public/anasayfa/kitap.webp
- public/anasayfa/mikro.webp
- public/anasayfa/sahne.webp
- public/anasayfa/salon.webp
- public/anasayfa/ses.webp
- public/anasayfa/sohbet.webp
- public/anasayfa/toplum.webp
- public/anasayfa/turna.webp
- public/anasayfa/ufuk.webp
- public/anasayfa/vapur.webp
- public/anasayfa/yaprak.webp
- public/anasayfa/yazi.webp
- public/anasayfa/yol.webp
