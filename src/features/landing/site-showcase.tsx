import Image from "next/image";
import { ArrowUpRight, Flower2, Trophy, Zap } from "lucide-react";
import "./showcase.css";

const examples = [
  { id: "power", name: "POWER", icon: Zap, profession: "Trener personalny", heading: ["Trening", "personalny"], subtitle: "Siła · Forma · Wyniki", action: "Umów trening", photo: "/images/landing/hero1.webp", description: "Dynamiczna strona, która podkreśla energię, siłę i charakter Twoich treningów." },
  { id: "balance", name: "BALANCE", icon: Flower2, profession: "Studio jogi i pilatesu", heading: ["Joga", "i Pilates"], subtitle: "Równowaga · Mobilność · Zdrowie", action: "Poznaj zajęcia", photo: "/images/landing/showcase-balance.webp", description: "Jasny, naturalny design, który oddaje harmonię, spokój i zdrowy styl życia." },
  { id: "elite", name: "ELITE", icon: Trophy, profession: "Trener tenisa", heading: ["Trening", "tenisowy"], subtitle: "Technika · Rozwój · Pasja", action: "Poznaj ofertę", photo: "/images/landing/showcase-elite.webp", description: "Elegancka strona premium, która buduje wizerunek eksperta i wyróżnia Twoją ofertę." },
] as const;

function WebsiteExample({ example }: { example: typeof examples[number] }) {
  const Icon = example.icon;
  return (
    <article className={`showcase-example showcase-${example.id}`}>
      <div className="showcase-device" aria-hidden="true">
        <div className="showcase-screen">
          <div className="showcase-camera" />
          <div className="showcase-website">
            <Image src={example.photo} alt="" fill unoptimized sizes="(max-width: 760px) 85vw, 33vw" className="showcase-photo" />
            <div className="showcase-photo-shade" />
            <div className="showcase-demo-nav">
              <div><Icon /><b>{example.name}<small>{example.profession}</small></b></div>
              <span>Oferta &nbsp; O mnie &nbsp; Kontakt</span>
            </div>
            <div className="showcase-demo-copy">
              <strong>{example.heading[0]}<br />{example.heading[1]}</strong>
              <span>{example.subtitle}</span>
              <b className="showcase-demo-action">{example.action}<ArrowUpRight /></b>
            </div>
          </div>
        </div>
        <div className="showcase-keyboard"><i /></div>
      </div>
      <div className="showcase-caption">
        <div className="showcase-caption-title"><Icon aria-hidden="true" /><div><h3>{example.name}</h3><p>{example.profession}</p></div></div>
        <div className="showcase-accent-line" />
        <p className="showcase-description">{example.description}</p>
      </div>
    </article>
  );
}

export function SiteShowcase() {
  return (
    <section className="landing-examples" aria-labelledby="showcase-heading" id="showcase">
      <div className="showcase-corner showcase-corner-top" aria-hidden="true" />
      <div className="showcase-corner showcase-corner-bottom" aria-hidden="true" />
      <div className="showcase-inner">
        <header className="showcase-intro">
          <p>PRZYKŁADOWE STRONY</p>
          <h2 id="showcase-heading">Twój biznes zasługuje na <span>świetną stronę.</span></h2>
          <div>Niezależnie od tego, czym się zajmujesz, pokaż swoją ofertę w profesjonalny sposób.</div>
        </header>
        <div className="showcase-grid" tabIndex={0} role="region" aria-label="Trzy przykładowe style stron">
          {examples.map(example => <WebsiteExample key={example.id} example={example} />)}
        </div>
        <p className="showcase-mobile-hint">Przesuń, aby zobaczyć kolejne style <span aria-hidden="true">→</span></p>
      </div>
    </section>
  );
}
