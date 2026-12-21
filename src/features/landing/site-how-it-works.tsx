import Image from "next/image";
import { ArrowRight, ArrowUpRight, Camera, Check, ChevronDown, ChevronRight, Copy, Layers, Pencil, Rocket } from "lucide-react";
import { Button } from "@/components/ui/button";
import "./how-it-works.css";

const steps = [
  { title: "Opowiedz nam o swoim biznesie.", description: "Podaj najważniejsze informacje, aby dopasować stronę do Twojej oferty.", icon: Pencil },
  { title: "Wybierz wygląd swojej strony.", description: "Skorzystaj z gotowych, profesjonalnych szablonów i dopasuj je do swojej marki.", icon: Layers },
  { title: "Opublikuj i pozyskuj klientów.", description: "Udostępnij swoją stronę i daj nowym klientom łatwy sposób na kontakt.", icon: Rocket },
] as const;

function DemoBrand() {
  return <div className="how-demo-brand"><svg width="26" height="20" viewBox="0 0 48 38" aria-hidden="true"><path fill="var(--primary)" d="M14 3H23L9 29H0L14 3ZM27 3H36L22 29H13L27 3ZM40 3H48L29 37H20L40 3Z"/></svg><b>Multisport</b></div>;
}

function DemoProgress({ current }: { current: number }) {
  return <div className="how-demo-progress">{["Biznes", "Wygląd", "Publikacja"].map((label, index) => <div key={label} data-current={index === current}><i>{index + 1}</i><span>{label}</span></div>)}</div>;
}

function DemoBusiness() {
  return <div className="how-demo-body">
    <strong className="how-demo-title">Twój biznes</strong>
    <div className="how-demo-business">
      <div className="how-demo-fields"><div><span>Rodzaj działalności</span><div className="how-demo-input">Trener personalny <ChevronDown /></div></div><div><span>Nazwa firmy</span><div className="how-demo-input">TeamFit Studio</div></div></div>
      <div className="how-demo-upload"><Image src="/images/landing/act_1.webp" alt="" fill sizes="160px" unoptimized/><span><Camera /></span></div>
    </div>
    <div className="how-demo-next">Dalej <ArrowRight /></div>
  </div>;
}

function DemoStyles() {
  return <div className="how-demo-body">
    <strong className="how-demo-title">Wybierz szablon</strong>
    <div className="how-demo-templates">
      {[["POWER","hero1.webp"],["BALANCE","showcase-balance.webp"],["ELITE","showcase-elite.webp"]].map(([name, photo], index) => <div key={name} data-selected={index === 0}><Image src={"/images/landing/" + photo} alt="" fill sizes="120px" unoptimized/><b>{name}</b>{index === 0 && <span><Check /></span>}</div>)}
    </div>
    <div className="how-demo-next">Dalej <ArrowRight /></div>
  </div>;
}

function DemoPublish() {
  return <div className="how-demo-body how-demo-published">
    <div className="how-demo-result"><div className="how-demo-success"><Check /></div><strong>Gotowe!</strong><span>Tak może wyglądać Twoja publikacja.</span><div className="how-demo-address">teamfit.multisport.pl <Copy /></div></div>
    <div className="how-demo-site"><div className="how-demo-site-screen"><Image src="/images/landing/act_1.webp" alt="" fill sizes="220px" unoptimized/><div><b>TeamFit<br/>Studio</b><span>Trening personalny</span><i>Umów trening ↗</i></div></div><div className="how-demo-site-base"/></div>
  </div>;
}

export function SiteHowItWorks() {
  return <section className="landing-how" id="jak-to-dziala" aria-labelledby="how-heading">
    <div className="how-inner">
      <header className="how-intro"><p><i/>JAK TO DZIAŁA<i/></p><h2 id="how-heading">Własna strona w <span>3 prostych krokach.</span></h2><div>Bez technicznej wiedzy. Szybko, wygodnie i dokładnie tak, jak potrzebujesz.</div></header>
      <ol className="how-grid">
        {steps.map((step, index) => {const Icon = step.icon; return <li key={step.title} className="how-step">
          <div className="how-step-copy"><span className="how-number" aria-hidden="true">0{index + 1}</span><div className="how-step-heading"><span><Icon aria-hidden="true"/></span><h3>{step.title}</h3></div><p>{step.description}</p></div>
          <div className="how-demo" role="img" aria-label={["Przykładowy formularz danych działalności","Przykładowy wybór jednego z trzech stylów","Przykładowy ekran potwierdzenia publikacji"][index]}><div aria-hidden="true"><DemoBrand/><DemoProgress current={index}/>{index === 0 ? <DemoBusiness/> : index === 1 ? <DemoStyles/> : <DemoPublish/>}</div></div>
          {index < 2 && <span className="how-connector" aria-hidden="true"><ChevronRight/></span>}
        </li>;})}
      </ol>
      <div className="how-cta"><Button type="button" aria-disabled="true" title="Kreator w przygotowaniu" className="h-14 cursor-default rounded-[18px] px-8 text-base font-extrabold hover:bg-primary sm:h-16 sm:text-lg">Stwórz swoją stronę teraz <ArrowUpRight aria-hidden="true" className="size-5"/></Button></div>
    </div>
  </section>;
}
