import Image from "next/image";
import { ArrowUpRight, Dumbbell, Flower2, UserRound, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import "./audience.css";

const groups = [
  { icon: Dumbbell, title: "Obiekty sportowe", description: "Siłownie, kluby fitness, studia treningowe i baseny." },
  { icon: UserRound, title: "Trenerzy i instruktorzy", description: "Trening personalny, sporty, taniec i zajęcia grupowe." },
  { icon: Flower2, title: "Studia specjalistyczne", description: "Joga, pilates, EMS i wellness." },
] as const;

const portraits = [
  { icon: Dumbbell, image: "act_1.webp", title: "Kluby fitness", second: "i siłownie", className: "audience-fitness" },
  { icon: Flower2, image: "showcase-balance.webp", title: "Studia jogi", second: "i wellness", className: "audience-balance" },
  { icon: Trophy, image: "showcase-elite.webp", title: "Szkoły i kluby", second: "sportowe", className: "audience-sport" },
] as const;

export function SiteAudience() {
  return (
    <section className="landing-audience" id="dla-kogo" aria-labelledby="audience-heading">
      <div className="audience-inner">
        <div className="audience-copy">
          <p className="audience-eyebrow"><i aria-hidden="true"/>DLA KOGO?<i aria-hidden="true"/></p>
          <h2 id="audience-heading">Dla wszystkich, którzy <span>rozwijają biznes w aktywności.</span></h2>
          <p className="audience-lead">Multisport Web Page Creator to rozwiązanie dla obiektów, trenerów i specjalistów, którzy chcą być tam, gdzie są ich klienci – online.</p>
          <ul className="audience-groups">
            {groups.map(group => {const Icon=group.icon;return <li key={group.title}><span className="audience-group-icon"><Icon aria-hidden="true"/></span><div><h3>{group.title}</h3><p>{group.description}</p></div></li>;})}
          </ul>
          <Button type="button" aria-disabled="true" title="Kreator w przygotowaniu" className="audience-cta cursor-default rounded-[16px] font-extrabold hover:bg-primary">Stwórz swoją stronę <ArrowUpRight aria-hidden="true" className="size-5"/></Button>
        </div>
        <div className="audience-visual">
          <div className="audience-stripes" aria-hidden="true"><i/><i/><i/></div>
          <div className="audience-portraits" role="region" aria-label="Przykładowe działalności sportowe" tabIndex={0}>
          {portraits.map(portrait => {const Icon=portrait.icon;return <figure key={portrait.image} className={`audience-portrait ${portrait.className}`}><div className="audience-photo"><Image src={`/images/landing/${portrait.image}`} alt="" fill sizes="(max-width: 600px) 70vw, (max-width: 1050px) 30vw, 19vw" unoptimized/><div className="audience-photo-shade"/></div><figcaption><Icon aria-hidden="true"/><span>{portrait.title}<br/>{portrait.second}</span></figcaption></figure>;})}
          </div>
        </div>
      </div>
    </section>
  );
}
