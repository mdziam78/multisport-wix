import { SupabaseConnectionStatus } from "@/lib/supabase/connection-status";
import { isDevelopmentSurface } from "@/lib/development-surface";
import { SiteHeader } from "@/features/landing/site-header";
import { SiteShowcase } from "@/features/landing/site-showcase";
import { SiteHowItWorks } from "@/features/landing/site-how-it-works";
import { SiteAudience } from "@/features/landing/site-audience";
import { SiteBenefits } from "@/features/landing/site-benefits";
import { SiteTemplateStudio } from "@/features/landing/site-template-studio";
import { SitePricing } from "@/features/landing/site-pricing";
import { SiteFaq } from "@/features/landing/site-faq";
import { SiteFinalCta } from "@/features/landing/site-final-cta";
import { SiteFooter } from "@/features/landing/site-footer";
import { SiteHero } from "@/features/landing/site-hero";
import Link from "next/link";
import "@/features/landing/landing.css";

export const dynamic = "force-dynamic";

export default function Home() {
  return (
    <div className="energy min-h-screen bg-card text-foreground">
      <SiteHeader />
      <main className="overflow-hidden">
        <SiteHero />
        <SiteShowcase />
        <SiteHowItWorks />
        <SiteAudience />
        <SiteBenefits />
        <SiteTemplateStudio />
        <SitePricing />
        <SiteFaq />
        <SiteFinalCta />
      </main>
      <SiteFooter />
      {isDevelopmentSurface() && (
        <aside className="mx-auto max-w-[1728px] px-5 pb-5 text-xs text-muted-foreground sm:px-8 lg:px-12">
          {process.env.NODE_ENV === "development" && <SupabaseConnectionStatus />}
          <Link href="/design-system" className="underline underline-offset-4">Design System / ENERGY</Link>
        </aside>
      )}
    </div>
  );
}
