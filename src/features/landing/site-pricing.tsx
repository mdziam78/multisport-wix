import { ArrowRight, Check, Gem, Globe, Rocket } from "lucide-react";
import { Button } from "@/components/ui/button";
import "./pricing.css";

const common = [
  "Hosting i certyfikat SSL",
  "Strona dopasowana do urządzeń mobilnych",
  "Szablony POWER, BALANCE i ELITE",
  "Samodzielna edycja treści",
  "Formularz kontaktowy",
  "Podstawowe SEO",
] as const;

const extra = [
  "Galeria zdjęć i cennik usług",
  "Statystyki odwiedzin",
  "Asystent AI do tworzenia treści",
  "Strona bez oznaczeń Multisport",
] as const;

function Features({ items }: { items: readonly string[] }) {
  return <ul className="pricing-features">{items.map(item => <li key={item}><Check aria-hidden="true"/><span>{item}</span></li>)}</ul>;
}

export function SitePricing() {
  return (
    <section className="landing-pricing" id="cennik" aria-labelledby="pricing-heading">
      <div className="pricing-inner">
        <header className="pricing-intro">
          <p><i aria-hidden="true"/>CENNIK<i aria-hidden="true"/></p>
          <h2 id="pricing-heading">Zacznij za darmo. <span>Rozwijaj się w swoim tempie.</span></h2>
          <div>Dwa proste pakiety. Wybierz rozwiązanie dla swojego biznesu.</div>
        </header>
        <div className="pricing-grid">
          <article className="pricing-card" aria-labelledby="pricing-free">
            <div className="pricing-card-heading"><span className="pricing-icon"><Rocket aria-hidden="true"/></span><div><h3 id="pricing-free">FREE</h3><p>Na dobry początek</p></div></div>
            <div className="pricing-amount"><strong>0 zł</strong></div>
            <div className="pricing-address"><Globe aria-hidden="true"/><div><small>Twój adres internetowy</small><span>www.multisport.pl/<b>twojanazwa</b></span></div></div>
            <div className="pricing-details"><p>Zaistniej w internecie.</p><Features items={common}/><p className="pricing-brand-note">Z oznaczeniem Multisport.</p></div>
            <Button type="button" aria-disabled="true" title="Kreator w przygotowaniu" className="pricing-cta cursor-default hover:bg-primary">Zacznij za darmo <ArrowRight aria-hidden="true"/></Button>
          </article>
          <article className="pricing-card pricing-pro" aria-labelledby="pricing-pro">
            <div className="pricing-card-heading"><span className="pricing-icon"><Gem aria-hidden="true"/></span><div><h3 id="pricing-pro">PRO</h3><p>Dla rozwijających się firm</p></div></div>
            <div className="pricing-amount"><strong>69,00 zł</strong><small>Okres rozliczenia i VAT do potwierdzenia</small></div>
            <div className="pricing-address"><Globe aria-hidden="true"/><div><small>Twój profesjonalny adres</small><span><b>twojanazwa</b>.multisport.pl</span></div></div>
            <div className="pricing-details"><p>Wszystko z FREE, a dodatkowo:</p><Features items={extra}/></div>
            <Button type="button" aria-disabled="true" title="Abonament w przygotowaniu" className="pricing-cta cursor-default hover:bg-primary">Wybierz PRO <ArrowRight aria-hidden="true"/></Button>
          </article>
        </div>
      </div>
    </section>
  );
}
