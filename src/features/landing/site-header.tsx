"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";

const navigation = ["Jak to działa", "Szablony", "Cennik"];

function Brand() {
  return (
    <Link href="/" aria-label="Multisport Web Page Creator – strona główna" className="inline-flex shrink-0 items-center gap-2.5">
      <svg width="48" height="38" viewBox="0 0 48 38" fill="none" aria-hidden="true" className="h-8 w-10 sm:h-[38px] sm:w-12">
        <path d="M14 3H23L9 29H0L14 3ZM27 3H36L22 29H13L27 3ZM40 3H48L29 37H20L40 3Z" fill="var(--primary)"/>
      </svg>
      <span className="flex flex-col">
        <span className="text-[23px] leading-[0.98] font-extrabold tracking-[-0.055em] sm:text-[30px]">MULTISPORT</span>
        <span className="mt-1 text-[9px] leading-none font-semibold tracking-[0.105em] sm:text-[12px]">WEB PAGE CREATOR</span>
      </span>
    </Link>
  );
}

function Navigation({ mobile = false, onNavigate }: { mobile?: boolean; onNavigate?: () => void }) {
  return (
    <nav aria-label={mobile ? "Nawigacja mobilna" : "Nawigacja główna"} className={mobile ? "flex flex-col gap-1" : "flex items-center gap-7 xl:gap-10"}>
      {navigation.map((label) => (label === "Jak to działa" || label === "Szablony") ? (
        <a key={label} href={label === "Szablony" ? "#szablony" : "#jak-to-dziala"} onClick={onNavigate} className={`font-bold text-foreground ${mobile ? "flex min-h-12 items-center rounded-lg px-3 text-base" : "whitespace-nowrap text-[15px] xl:text-base"}`}>{label}</a>
      ) : (
        <button key={label} type="button" aria-disabled="true" title="Sekcja w przygotowaniu" className={`cursor-default text-left font-bold text-foreground ${mobile ? "min-h-12 rounded-lg px-3 text-base" : "whitespace-nowrap text-[15px] xl:text-base"}`}>
          {label}
        </button>
      ))}
    </nav>
  );
}

function Actions({ mobile = false }: { mobile?: boolean }) {
  return (
    <div className={mobile ? "grid gap-3" : "flex shrink-0 items-center gap-3"}>
      <Button type="button" aria-disabled="true" title="Logowanie w przygotowaniu" variant="outline" className="h-12 cursor-default rounded-[16px] border-[#a5a5a5] bg-card px-6 text-base font-extrabold shadow-none hover:bg-card">Zaloguj się</Button>
      <Button type="button" aria-disabled="true" title="Kreator w przygotowaniu" className="h-12 cursor-default rounded-[16px] px-6 text-base font-extrabold hover:bg-primary has-[>svg]:px-6">
        Stwórz stronę <ArrowUpRight aria-hidden="true" className="size-5" />
      </Button>
    </div>
  );
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-black/[0.05] bg-white/95 backdrop-blur-md" onKeyDown={(event) => { if (event.key === "Escape" && open) { setOpen(false); document.getElementById("landing-menu-toggle")?.focus(); } }}>
      <div className="mx-auto flex h-[76px] max-w-[1728px] items-center justify-between gap-5 px-5 sm:px-8 lg:h-[100px] lg:px-12 xl:px-16">
        <Brand />
        <div className="hidden lg:block"><Navigation /></div>
        <div className="hidden lg:block"><Actions /></div>
        <Button id="landing-menu-toggle" type="button" variant="ghost" size="icon" className="lg:hidden" aria-label={open ? "Zamknij menu" : "Otwórz menu"} aria-expanded={open} aria-controls="landing-mobile-menu" onClick={() => setOpen(!open)}>
          {open ? <X aria-hidden="true" className="size-6" /> : <Menu aria-hidden="true" className="size-6" />}
        </Button>
      </div>
      <div id="landing-mobile-menu" hidden={!open} className="border-t bg-card px-5 pb-6 pt-3 lg:hidden">
        <Navigation mobile onNavigate={() => setOpen(false)} />
        <div className="mt-4"><Actions mobile /></div>
      </div>
    </header>
  );
}
