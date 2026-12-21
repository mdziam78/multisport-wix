import { Layers, Mail, Search, SlidersHorizontal } from "lucide-react";
import "./benefits.css";

const benefits = [
  { icon: Mail, title: "Więcej szans na kontakt", description: "Formularz i dane kontaktowe w jednym miejscu." },
  { icon: Layers, title: "Profesjonalny wizerunek", description: "Spójna strona dopasowana do Twojej marki." },
  { icon: SlidersHorizontal, title: "Pełna kontrola", description: "Samodzielnie zmieniasz treści, zdjęcia i ofertę." },
  { icon: Search, title: "Widoczność online", description: "Strona mobilna i podstawy SEO." },
] as const;

export function SiteBenefits() {
  return (
    <section className="landing-benefits-section" id="korzysci" aria-labelledby="benefits-heading">
      <div className="benefits-inner">
        <div className="benefits-copy">
          <p className="benefits-eyebrow"><i aria-hidden="true"/>KORZYŚCI<i aria-hidden="true"/></p>
          <h2 id="benefits-heading">Ty rozwijasz biznes. <span>My upraszczamy obecność online.</span></h2>
          <p className="benefits-lead">Wszystko, czego potrzebujesz, aby zaprezentować swoją ofertę i ułatwić klientom kontakt.</p>
        </div>
        <ul className="benefits-grid">
          {benefits.map(({ icon: Icon, title, description }) => (
            <li className="benefits-card" key={title}>
              <div className="benefits-card-heading">
                <span className="benefits-icon"><Icon aria-hidden="true"/></span>
                <h3>{title}</h3>
              </div>
              <p>{description}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
