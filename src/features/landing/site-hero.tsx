import Image from "next/image";
import { ArrowUpRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

function ProductShowcase() {
  return (
    <div className="landing-showcase" role="img" aria-label="Przykładowa strona FITLAB na laptopie i smartfonie">
      <div className="landing-stripes" aria-hidden="true"><i /><i /><i /></div>
      <div className="landing-device-laptop" aria-hidden="true">
        <Image src="/images/landing/laptop-mockup.webp" alt="" width={1000} height={563} unoptimized priority className="landing-laptop-frame" />
        <div className="landing-laptop-display">
          <div className="landing-laptop-nav"><b>FITLAB<span>.</span></b><small>O mnie　 Oferta　 Kontakt</small></div>
          <div className="landing-laptop-copy">
            <small>TRENING PERSONALNY</small>
            <strong>Trening<br/><em>Personalny</em></strong>
            <span>Indywidualny plan. Realne efekty.</span>
            <b className="landing-demo-cta">Umów trening ↗</b>
          </div>
        </div>
      </div>
      <div className="landing-device-phone" aria-hidden="true">
        <Image src="/images/landing/phone-mockup.webp" alt="" width={675} height={1370} unoptimized priority className="landing-phone-frame" />
        <div className="landing-phone-display">
          <div className="landing-phone-nav"><b>FITLAB<span>.</span></b><span>☰</span></div>
          <div className="landing-phone-copy"><strong>Siła.<br/>Wytrzymałość.<br/><em>Sprawność.</em></strong><span>Trening dopasowany do Ciebie.</span><b className="landing-demo-cta">Umów trening ↗</b></div>
        </div>
        <div className="landing-phone-notch" />
      </div>
    </div>
  );
}

export function SiteHero() {
  return (
    <section aria-labelledby="landing-heading" className="landing-hero">
      <div className="landing-copy">
        <h1 id="landing-heading">Twój sport.<br/>Twoja marka.<br/><span className="landing-underlined">Twoja strona.</span></h1>
        <p>Profesjonalna strona internetowa dla Twojej działalności sportowej. Stwórz ją w kilka minut i zacznij pozyskiwać nowych klientów.</p>
        <Button type="button" aria-disabled="true" title="Kreator w przygotowaniu" className="landing-hero-cta cursor-default rounded-[16px] font-extrabold hover:bg-primary">Stwórz stronę za darmo <ArrowUpRight aria-hidden="true" className="size-6" /></Button>
        <div className="landing-benefits">{["Bez programowania", "Bez agencji", "Bez komplikacji"].map((item) => <span key={item}><Check aria-hidden="true" className="size-4"/>{item}</span>)}</div>
      </div>
      <ProductShowcase />
    </section>
  );
}
