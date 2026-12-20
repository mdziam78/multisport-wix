import Image from "next/image";
import { ArrowUpRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

function ProductShowcase() {
  return (
    <div className="landing-showcase">
      <Image
        src="/images/landing/hero-laptop.png"
        alt="Przykładowa strona trenera personalnego FITLAB na laptopie i smartfonie, z trzema limonkowymi pasami w tle"
        width={1648}
        height={928}
        sizes="(max-width: 900px) 100vw, 55vw"
        unoptimized
        priority
        className="landing-product-image"
      />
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
