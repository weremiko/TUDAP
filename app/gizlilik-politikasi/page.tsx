import type { Metadata } from "next"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"

export const metadata: Metadata = {
  title: "Gizlilik Politikası",
  description: "TÜDAP gizlilik politikası — kişisel verilerinizin nasıl işlendiği hakkında bilgi.",
  alternates: { canonical: "https://dilbilim.org.tr/gizlilik-politikasi" },
}

const SECTIONS = [
  {
    title: "Toplanan Veriler",
    body: "Sesbilimsel Abece Çeviricisi için giriş yapmanız gerekir. Sorgu günlüklerinde gönderdiğiniz metin, IPA çıktısı, karakter sayısı, çevriyazı türü, sorgu zamanı ve kullanıcı kimliğiniz kaydedilir. IP adresiniz kaydedilmez. Bu kayıtlar kullanım analizi, sorgu sınırlarının uygulanması ve kalite kontrolü için kullanılır.",
  },
  {
    title: "Hata Raporları",
    body: "Hata bildiri gönderdiğinizde, mesajınız, email adresiniz (eğer gönderildiyse) ve ilgili URL'yi emniyetli şekilde kaydederiz. Bu veriler sadece platform sorunlarını çözmek amacıyla kullanıcılar ve sistem yöneticileri tarafından incelenebilir.",
  },
  {
    title: "KEYNOTE’26 Etkinlik Kaydı",
    body: "KEYNOTE’26 kaydında ad, soyad, e-posta, kurum, bölüm ve katılımcı türü bilgileri; etkinlik kaydı, dijital bilet oluşturma ve giriş doğrulaması için işlenir. Aydınlatma onayınızın zamanı ve metin sürümü de kayıtla birlikte saklanır. QR kod tarayıcınızda üretilir ve herkese açık doğrulama sayfasında ad, kurum veya bölüm bilgileriniz gösterilmez. Kayıt e-postası gönderilmez. Etkinlik veri sorumlusu ve saklama süresi organizatör tarafından yayın öncesinde ayrıca doğrulanmalıdır.",
  },
  {
    title: "İçerik Başvuruları ve Medya Dosyaları",
    body: "Üyelerin gönderdiği içerik başvurularındaki başlık, açıklama, metin ve hesap bilgileri başvuruyu değerlendirmek için saklanır. Video, podcast ve PDF dosyaları private Vercel Blob depolamasında tutulur. Dosyalar yalnızca yayımlanmış içeriklerde veya başvuruyu yapan üye ve yetkili moderatörler tarafından görüntülenebilir; medya bağlantıları kısa ömürlü imzalı erişimle sunulur.",
  },
  {
    title: "Çerezler ve Yerel Depolama",
    body: "Better Auth, oturum açma ve güvenlik için gerekli oturum çerezlerini kullanır. Son çevriyazı taslağı, sonucu ve tercihleriniz ile duyuru kapatma bilgisi tarayıcınızın localStorage alanında tutulabilir. Anonim site kullanım istatistikleri için rastgele ziyaretçi ve oturum kimlikleri, ziyaret edilen sayfa, harici yönlendiren sitenin alan adı, cihaz/tarayıcı kategorisi ve zaman bilgisi yalnızca çerez tercih bandında kabul etmeniz hâlinde kendi PostgreSQL veritabanımızda saklanır. IP adresi, tam kullanıcı aracısı veya hesap bilgisi bu istatistik kayıtlarına eklenmez. Google Tag Manager kapsayıcısı ve Google AdSense reklam kodu da yalnızca kabul etmeniz hâlinde yüklenir; kapsayıcıdaki etiketler Google’ın kendi gizlilik açıklamalarına göre veri işleyebilir. Tercihinizi reddetmeye çevirmeniz yeni ölçümü durdurur ve istatistik çerezlerini siler; tercihinizi sayfa altındaki Çerez tercihleri bağlantısından değiştirebilirsiniz.",
  },
  {
    title: "Üçüncü Taraf Hizmetler",
    body: "Uygulama Vercel üzerinde barındırılır; veritabanı Neon/PostgreSQL, yüklenen medya dosyaları Vercel Blob hizmetlerini kullanır. Vercel Analytics bu uygulamada etkin değildir. Google Tag Manager ve Google AdSense yalnızca çerez tercih bandında kabul eden ziyaretçiler için yüklenir; kapsayıcıda etkinleştirilen etiketler ve reklam hizmeti Google’ın kendi gizlilik açıklamalarına göre veri işleyebilir.",
  },
  {
    title: "Veri Saklama ve Güvenliği",
    body: "Sorgu günlükleri, hesap bilgileri ve başvuru kayıtları Neon Postgres veritabanında depolanır. Uygulama verilerine erişim yetkilendirme ile sınırlandırılır; medya dosyaları private Blob depolamasında tutulur ve erişim her istekte içerik yayını veya kullanıcı rolüne göre denetlenir. Tüm bağlantılar HTTPS üzerinden şifrelenir.",
  },
  {
    title: "Çocukların Gizliliği",
    body: "Platform 13 yaş altı çocuklardan bilerek kişisel bilgi toplamaz. Ebeveyn ve vasiler, çocuklarının internet kullanımını denetlemekle sorumludur.",
  },
  {
    title: "İletişim",
    body: "Gizlilik politikamızla ilgili sorularınız için eren@dilbilim.org.tr adresine ulaşabilirsiniz.",
  },
]

export default function GizlilikPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SiteHeader />
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-3xl py-14 flex-1">
        <div className="space-y-2 mb-10">
          <p className="text-xs uppercase tracking-widest text-accent font-medium">Yasal</p>
          <h1 className="text-3xl md:text-4xl font-serif font-bold text-foreground">Gizlilik Politikası</h1>
          <p className="text-sm text-muted-foreground">Son güncelleme: Aralık 2026</p>
        </div>
        <div className="space-y-8">
          {SECTIONS.map(({ title, body }) => (
            <div key={title}>
              <h2 className="text-base font-semibold text-foreground mb-2">{title}</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
