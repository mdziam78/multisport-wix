import { Minus, Plus } from "lucide-react";
import "./faq.css";

const questions = [
  { question: "Czy muszę znać się na tworzeniu stron?", answer: "Nie. Wystarczy uzupełnić informacje o swojej działalności i ofercie, dodać zdjęcie oraz dane kontaktowe i wybrać styl strony. Nie potrzebujesz wiedzy technicznej." },
  { question: "Czy mogę stworzyć stronę za darmo?", answer: "Tak. Pakiet FREE obejmuje stronę pod adresem www.multisport.pl/twojanazwa, hosting, certyfikat SSL, trzy style, samodzielną edycję, formularz kontaktowy i podstawowe SEO." },
  { question: "Czy moja strona będzie działać na telefonie?", answer: "Tak. Wszystkie trzy style są projektowane z myślą o smartfonach, tabletach i komputerach. Nie musisz tworzyć oddzielnej wersji mobilnej." },
  { question: "Czy mogę później zmieniać treści i zdjęcia?", answer: "Tak. W panelu swojej strony możesz samodzielnie aktualizować ofertę, opisy, zdjęcia oraz dane kontaktowe, a następnie publikować zmiany." },
  { question: "Czym różnią się pakiety FREE i PRO?", answer: "PRO oferuje adres twojanazwa.multisport.pl, galerię zdjęć, cennik usług, statystyki odwiedzin, asystenta AI do tworzenia treści oraz stronę bez oznaczeń Multisport. Podstawowe funkcje są dostępne także w FREE." },
  { question: "Czy klienci mogą kontaktować się ze mną przez stronę?", answer: "Tak. Formularz kontaktowy jest dostępny w obu pakietach. Wiadomości trafiają do panelu kontaktów, a o nowym zgłoszeniu otrzymujesz powiadomienie e-mail." },
] as const;

export function SiteFaq() {
  return (
    <section className="landing-faq" id="faq" aria-labelledby="faq-heading">
      <div className="faq-inner">
        <header className="faq-intro">
          <p className="faq-eyebrow"><i aria-hidden="true"/>FAQ<i aria-hidden="true"/></p>
          <h2 id="faq-heading">Masz pytania? <span>Mamy odpowiedzi.</span></h2>
          <p className="faq-lead">Wszystko, co warto wiedzieć przed stworzeniem własnej strony.</p>
        </header>
        <div className="faq-list">
          {questions.map(({ question, answer }, index) => (
            <details className="faq-item" name="multisport-landing-faq" key={question} open={index === 0}>
              <summary className="faq-question">
                <span>{question}</span>
                <span className="faq-toggle" aria-hidden="true"><Plus className="faq-plus"/><Minus className="faq-minus"/></span>
              </summary>
              <p className="faq-answer">{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
