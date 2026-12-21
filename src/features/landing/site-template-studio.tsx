"use client";

import { useState, useSyncExternalStore, type CSSProperties } from "react";
import Image from "next/image";
import { ArrowRight, Check, Dumbbell, Flower2, HeartPulse, Info, LockKeyhole, Menu, Monitor, Smartphone, Target, Trophy, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import "./template-studio.css";

type Accent = { name: string; color: string; ink: string; highlight: string };
type StyleId = "power" | "balance" | "elite";
type Device = "desktop" | "mobile";
const styles: { id: StyleId; title: string; description: string; icon: typeof Zap; colors: Accent[] }[] = [
  { id: "power", title: "POWER", description: "Dynamiczny, sportowy, pełen energii.", icon: Zap, colors: [
    { name: "Limonka", color: "#c5f82a", ink: "#171717", highlight: "#c5f82a" },
    { name: "Niebieski", color: "#168ce3", ink: "#081522", highlight: "#65bcff" },
    { name: "Fiolet", color: "#aa85e9", ink: "#171126", highlight: "#c5a5ff" },
    { name: "Koral", color: "#ff7468", ink: "#23100e", highlight: "#ff9389" },
    { name: "Grafit", color: "#374151", ink: "#ffffff", highlight: "#cdd6e2" },
  ]},
  { id: "balance", title: "BALANCE", description: "Naturalny, spokojny, minimalistyczny.", icon: Flower2, colors: [
    { name: "Szałwia", color: "#53745a", ink: "#ffffff", highlight: "#3d6046" },
    { name: "Morski", color: "#236e70", ink: "#ffffff", highlight: "#236e70" },
    { name: "Lawenda", color: "#7459a6", ink: "#ffffff", highlight: "#654b91" },
    { name: "Terakota", color: "#a44d35", ink: "#ffffff", highlight: "#a44d35" },
    { name: "Granat", color: "#34465d", ink: "#ffffff", highlight: "#34465d" },
  ]},
  { id: "elite", title: "ELITE", description: "Elegancki, prestiżowy, profesjonalny.", icon: Trophy, colors: [
    { name: "Złoto", color: "#d4b77a", ink: "#21190e", highlight: "#e5cb94" },
    { name: "Błękit", color: "#79b5e0", ink: "#101f32", highlight: "#a2d0f1" },
    { name: "Bordo", color: "#a44962", ink: "#ffffff", highlight: "#f0a3b8" },
    { name: "Szmaragd", color: "#397d66", ink: "#ffffff", highlight: "#91d7b6" },
    { name: "Kość słoniowa", color: "#eee7d7", ink: "#1d242c", highlight: "#eee7d7" },
  ]},
];

const services = [
  { icon: Dumbbell, title: "Trening personalny", description: "Dopasowany do Twoich celów" },
  { icon: HeartPulse, title: "Plan treningowy", description: "Ruch w Twoim rytmie" },
  { icon: Target, title: "Trening online", description: "Wsparcie niezależnie od miejsca" },
] as const;

const compactQuery = "(max-width: 700px)";
function subscribeCompact(onChange: () => void) {
  const media = window.matchMedia(compactQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}
function getCompact() { return window.matchMedia(compactQuery).matches; }
function getServerCompact() { return false; }

function DemoWebsite({ styleId, accent, device }: { styleId: StyleId; accent: Accent; device: Device }) {
  const colors = {
    "--demo-accent": accent.color,
    "--demo-accent-ink": accent.ink,
    "--demo-highlight": accent.highlight,
  } as CSSProperties;
  return (
    <div className="studio-preview" data-style={styleId} data-device={device} data-color={accent.name} style={colors} data-testid="studio-preview">
      <div className="studio-demo-page" key={styleId}>
        <header className="studio-demo-header">
          <div className="studio-demo-brand"><Zap aria-hidden="true"/><div><b>TEAMFIT</b><small>STUDIO</small></div></div>
          <div className="studio-demo-nav" aria-hidden="true"><span>O nas</span><span>Oferta</span><span>Treningi</span><span>Kontakt</span></div>
          <span className="studio-demo-action studio-demo-header-action" aria-hidden="true">Umów trening <ArrowRight/></span>
          <Menu className="studio-demo-menu" aria-hidden="true"/>
        </header>
        <div className="studio-demo-hero">
          <div className="studio-demo-photo"><Image src="/images/landing/hero1.webp" alt="Trening w nowoczesnej siłowni" fill unoptimized sizes="(max-width: 700px) 90vw, 65vw"/></div>
          <div className="studio-demo-copy">
            <p className="studio-demo-kicker">TRENING PERSONALNY</p>
            <p className="studio-demo-title">Trenuj na swoich <span>zasadach.</span></p>
            <p className="studio-demo-description">Indywidualne treningi i dopasowany plan. Zadbaj o formę, zdrowie i energię.</p>
            <span className="studio-demo-action" aria-hidden="true">Umów trening <ArrowRight/></span>
          </div>
        </div>
        <div className="studio-demo-services">
          {services.map(({icon: Icon, title, description}) => <div key={title}><Icon aria-hidden="true"/><div><b>{title}</b><span>{description}</span></div></div>)}
        </div>
      </div>
    </div>
  );
}

export function SiteTemplateStudio() {
  const compact = useSyncExternalStore(subscribeCompact, getCompact, getServerCompact);
  const [styleId, setStyleId] = useState<StyleId>("power");
  const [colorIndex, setColorIndex] = useState(0);
  const [deviceOverride, setDeviceOverride] = useState<Device | null>(null);
  const device = deviceOverride ?? (compact ? "mobile" : "desktop");
  const selectedStyle = styles.find(style => style.id === styleId) ?? styles[0];
  const accent = selectedStyle.colors[colorIndex] ?? selectedStyle.colors[0];

  return (
    <section className="landing-studio" id="szablony" aria-labelledby="studio-heading">
      <div className="studio-inner">
        <header className="studio-intro">
          <p><i aria-hidden="true"/>STUDIO SZABLONÓW<i aria-hidden="true"/></p>
          <h2 id="studio-heading">Jedna oferta. Trzy style. <span>Twój charakter.</span></h2>
          <div>Zmień styl, kolor i zobacz, jak może wyglądać Twoja strona.</div>
        </header>
        <div className="studio-workspace">
          <aside className="studio-controls" aria-label="Ustawienia podglądu">
            <fieldset className="studio-style-group">
              <legend>Wybierz styl</legend>
              <div className="studio-style-options">
                {styles.map(({id, title, description, icon: Icon}) => (
                  <label key={id} className="studio-style-option" data-selected={styleId === id}>
                    <input type="radio" name="studio-style" value={id} checked={styleId === id} onChange={() => {setStyleId(id);setColorIndex(0);}} />
                    <span className="studio-style-icon"><Icon aria-hidden="true"/></span>
                    <span className="studio-style-text"><b>{title}</b><small>{description}</small></span>
                    <span className="studio-selected-mark" aria-hidden="true">{styleId === id && <Check/>}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset className="studio-color-group">
              <legend>Kolor przewodni</legend>
              <div className="studio-swatches">
                {selectedStyle.colors.map((color, index) => (
                  <label key={color.name} className="studio-swatch" data-selected={colorIndex === index} style={{"--swatch": color.color, "--swatch-ink": color.ink} as CSSProperties}>
                    <input type="radio" name="studio-color" aria-label={color.name} value={color.name} checked={colorIndex === index} onChange={() => setColorIndex(index)}/>
                    <span title={color.name}>{colorIndex === index && <Check aria-hidden="true"/>}</span>
                  </label>
                ))}
              </div>
              <p className="studio-color-name">Wybrany kolor: {accent.name}</p>
            </fieldset>
            <Button type="button" disabled title="Kreator w przygotowaniu" className="studio-choose h-14 w-full rounded-[18px] text-base font-extrabold">Wybieram ten styl <ArrowRight aria-hidden="true" className="size-5"/></Button>
            <p className="studio-choose-note">To interaktywne demo. Kreator jest w przygotowaniu.</p>
          </aside>
          <div className="studio-browser">
            <div className="studio-toolbar">
              <div className="studio-address"><span className="studio-dots" aria-hidden="true"><i/><i/><i/></span><span className="studio-url"><LockKeyhole aria-hidden="true"/> teamfit.multisport.pl</span></div>
              <div className="studio-device-options" role="group" aria-label="Urządzenie podglądu">
                <button type="button" aria-pressed={device === "desktop"} onClick={() => setDeviceOverride("desktop")}><Monitor aria-hidden="true"/>Desktop</button>
                <button type="button" aria-pressed={device === "mobile"} onClick={() => setDeviceOverride("mobile")}><Smartphone aria-hidden="true"/>Mobile</button>
              </div>
              <span className="studio-demo-label"><Info aria-hidden="true"/>Przykład: studio treningu personalnego</span>
            </div>
            <div className="studio-canvas" data-device={device} role="region" aria-label="Podgląd przykładowej strony" tabIndex={0}>
              <DemoWebsite styleId={styleId} accent={accent} device={device}/>
            </div>
            <p className="studio-scroll-hint">Przesuń podgląd w poziomie lub wybierz Mobile.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
