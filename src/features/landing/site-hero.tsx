import { ArrowUpRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

function ProductShowcase() {
  return (
    <div className="landing-showcase" role="img" aria-label="Przykładowe strony internetowe trenera fitness i studia jogi na laptopie oraz telefonie">
      <div className="landing-orbit" />
      <div className="landing-laptop">
        <div className="landing-laptop-screen">
          <div className="landing-demo-top"><strong>ADAM<span>FIT.</span></strong><span>O MNIE &nbsp; OFERTA &nbsp; KONTAKT</span></div>
          <div className="landing-fitness-demo">
            <div className="landing-fitness-photo" />
            <div className="landing-fitness-copy"><small>TRENER PERSONALNY</small><strong>Silniejszy.<br/>Każdego dnia.</strong><span>Trening dopasowany do Ciebie.</span><b>Umów trening ↗</b></div>
          </div>
          <div className="landing-demo-services"><strong>Twoja droga do formy.</strong><div><span>Trening personalny</span><span>Plan treningowy</span><span>Trening online</span></div></div>
        </div>
        <div className="landing-laptop-base" />
      </div>
      <div className="landing-phone">
        <div className="landing-phone-screen">
          <div className="landing-phone-top"><strong>balance.</strong><span>☰</span></div>
          <div className="landing-yoga-demo"><div className="landing-yoga-photo"/><div><small>STUDIO JOGI</small><strong>Znajdź swój<br/>rytm.</strong><span>Oddech. Ruch. Harmonia.</span><b>Dołącz do zajęć ↗</b></div></div>
          <div className="landing-phone-bottom"><strong>Przestrzeń dla Ciebie.</strong><span>Joga · Pilates · Relaks</span></div>
        </div>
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
