import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import "./final-cta.css";

export function SiteFinalCta() {
  return (
    <section className="landing-final-cta" aria-labelledby="final-cta-heading">
      <div className="final-cta-inner">
        <div className="final-cta-panel">
          <div className="final-cta-copy">
            <h2 id="final-cta-heading">Twój biznes. Twój ruch.<span>Czas na własną stronę.</span></h2>
            <p>Pokaż swoją ofertę światu i daj klientom łatwy sposób na kontakt.</p>
            <Button type="button" aria-disabled="true" title="Kreator w przygotowaniu" className="final-cta-button cursor-default hover:bg-primary">
              Stwórz stronę za darmo <ArrowUpRight aria-hidden="true"/>
            </Button>
          </div>
          <div className="final-cta-art" aria-hidden="true">
            <div className="final-cta-stripes"><i/><i/><i/></div>
          </div>
        </div>
      </div>
    </section>
  );
}
