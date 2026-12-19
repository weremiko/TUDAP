import Link from "next/link"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"

export function Keynote2027Site() {
  return (
    <div className="kn-page kn-2027-page">
      <SiteHeader />
      <main className="kn-main" id="top">
        <section className="kn-2027-hero">
          <div className="kn-2027-hero-copy">
            <p className="kn-2027-kicker">KEYNOTE’27 · TÜDAP</p>
            <h1>Yeni bir yıl.<br /><span>Yeni bir buluşma.</span></h1>
            <p className="kn-2027-intro">KEYNOTE’27 için tarih, yer ve konuşmacı bilgileri yakında duyurulacak.</p>
            <div className="kn-2027-status" aria-label="KEYNOTE 27 duyuru durumu">
              <div><span>TARİH</span><strong>Yakında duyurulacak</strong></div>
              <div><span>YER</span><strong>Yakında duyurulacak</strong></div>
              <div><span>KONUŞMACI</span><strong>Yakında duyurulacak</strong></div>
            </div>
          </div>
        </section>

        <section className="kn-2027-past" aria-labelledby="keynote-2026-title">
          <div>
            <p className="kn-2027-past-kicker">ÖNCEKİ ETKİNLİK</p>
            <h2 id="keynote-2026-title">KEYNOTE’26 arşivi</h2>
          </div>
          <div>
            <p>2026 lansman etkinliğinin tarih, yer, konuşmacı ve arşiv bilgilerini inceleyebilirsiniz.</p>
            <Link href="/keynote/2026" className="kn-2027-link">2026 ARŞİVİNİ GÖR <span aria-hidden="true">↗</span></Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
