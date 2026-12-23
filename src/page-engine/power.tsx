import type { CSSProperties } from 'react';
import '@fontsource-variable/manrope';
import type { PageDocument, PageImage } from './document';
import type { MediaResolver } from './renderer';
import { powerPalettes } from './appearance.mjs';
import styles from './power.module.css';

export function PowerRenderer({ document: d, resolveMedia }: { document: PageDocument & { appearance: { variant: 'power'; color: keyof typeof powerPalettes } }; resolveMedia: MediaResolver }) {
  const palette = powerPalettes[d.appearance.color];
  const tokens = { '--power-accent': palette.accent, '--power-accent-ink': palette.ink, '--power-highlight': palette.highlight } as CSSProperties;
  function image(media: PageImage, eager = false) {
    const asset = resolveMedia(media.asset);
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={asset.src} width={asset.width} height={asset.height} alt={media.alt} loading={eager ? 'eager' : 'lazy'} />;
  }
  return <article className={styles.power} style={tokens} data-template="power" data-palette={d.appearance.color} aria-label="Strona POWER">
    <a className={styles.skip} href="#power-contact">Przejdź do kontaktu</a>
    <header className={styles.header}>
      <a className={styles.brand} href="#power-hero">{d.logo && <span className={styles.logo}>{image(d.logo)}</span>}<span>{d.business.name}</span></a>
      <nav aria-label="Nawigacja strony"><a href="#power-offer">Oferta</a><a href="#power-contact">Kontakt</a></nav>
    </header>
    <section className={styles.hero} id="power-hero" aria-labelledby="power-title">
      <div className={styles.heroCopy}><span className={styles.mark} aria-hidden="true" /><h1 id="power-title">{d.business.name}</h1><p>{d.business.summary}</p><a className={styles.cta} href="#power-contact">Skontaktuj się <span aria-hidden="true">↗</span></a></div>
      <div className={styles.heroImage}>{image(d.hero, true)}</div>
    </section>
    {d.about?.trim() && <section className={styles.about} aria-labelledby="power-about"><div><p className={styles.eyebrow}>Poznaj mnie / nas</p><h2 id="power-about">O mnie / nas</h2></div><p>{d.about}</p></section>}
    <section className={styles.offer} id="power-offer" aria-labelledby="power-offer-title"><p className={styles.eyebrow}>Wybierz swój kierunek</p><h2 id="power-offer-title">Oferta</h2><ul className={styles.grid}>{d.services.map((service, i) => <li key={i}><span className={styles.number} aria-hidden="true">{String(i + 1).padStart(2, '0')}</span><h3>{service.name}</h3><p>{service.description}</p></li>)}</ul></section>
    {!!d.pricing?.length && <section className={styles.pricing} aria-labelledby="power-pricing"><h2 id="power-pricing">Cennik</h2><ul>{d.pricing.map(price => <li key={price.serviceIndex}><h3>{d.services[price.serviceIndex].name}</h3><p>{new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' }).format(price.amount / 100)}{price.unit?.trim() && <span> / {price.unit}</span>}</p></li>)}</ul></section>}
    {!!d.gallery?.length && <section className={styles.gallery} aria-labelledby="power-gallery"><h2 id="power-gallery">Galeria</h2><div className={styles.grid}>{d.gallery.map((media, i) => <figure key={i}>{image(media)}</figure>)}</div></section>}
    <section className={styles.contact} id="power-contact" aria-labelledby="power-contact-title"><div><p className={styles.eyebrow}>Zrób kolejny krok</p><h2 id="power-contact-title">Kontakt</h2>{d.contact.area?.trim() && <p>{d.contact.area}</p>}</div><ul>
      {d.contact.email && <li><span>E-mail</span><a href={`mailto:${encodeURIComponent(d.contact.email)}`}>{d.contact.email}</a></li>}
      {d.contact.phone && <li><span>Telefon</span><a href={`tel:${d.contact.phone.replace(/[ ()-]/g, '')}`}>{d.contact.phone}</a></li>}
      {d.contact.website && <li><span>Strona internetowa</span><a href={d.contact.website} target="_blank" rel="noopener noreferrer">Odwiedź stronę <span aria-hidden="true">↗</span></a></li>}
    </ul></section>
  </article>;
}
