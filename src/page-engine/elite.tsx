import type { CSSProperties } from 'react';
import '@fontsource-variable/manrope';
import type { PageDocument, PageImage } from './document';
import type { MediaResolver } from './renderer';
import { elitePalettes } from './appearance.mjs';
import styles from './elite.module.css';

export function EliteRenderer({ document: d, resolveMedia }: { document: PageDocument & { appearance: { variant: 'elite'; color: keyof typeof elitePalettes } }; resolveMedia: MediaResolver }) {
  const palette = elitePalettes[d.appearance.color];
  const tokens = { '--elite-accent': palette.accent, '--elite-ink': palette.ink, '--elite-highlight': palette.highlight } as CSSProperties;
  function image(media: PageImage, eager = false) {
    const asset = resolveMedia(media.asset);
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={asset.src} width={asset.width} height={asset.height} alt={media.alt} loading={eager ? 'eager' : 'lazy'} />;
  }
  return <article className={styles.elite} style={tokens} data-template="elite" data-palette={d.appearance.color} aria-label="Strona ELITE">
    <a className={styles.skip} href="#elite-contact">Przejdź do kontaktu</a>
    <header className={styles.header}>
      <a className={styles.brand} href="#elite-hero">{d.logo && <span className={styles.logo}>{image(d.logo)}</span>}<span>{d.business.name}</span></a>
      <nav aria-label="Nawigacja strony"><a href="#elite-offer">Oferta</a><a href="#elite-contact">Kontakt</a></nav>
    </header>
    <section className={styles.hero} id="elite-hero" aria-labelledby="elite-title">
      <div className={styles.heroCopy}><span className={styles.rule} aria-hidden="true" /><h1 id="elite-title">{d.business.name}</h1><p>{d.business.summary}</p><a className={styles.cta} href="#elite-contact">Skontaktuj się <span aria-hidden="true">↗</span></a></div>
      <figure className={styles.heroImage}>{image(d.hero, true)}</figure>
    </section>
    {d.about?.trim() && <section className={styles.about} aria-labelledby="elite-about"><h2 id="elite-about">O mnie / nas</h2><p>{d.about}</p></section>}
    <section className={styles.offer} id="elite-offer" aria-labelledby="elite-offer-title"><h2 id="elite-offer-title">Oferta</h2><ul>{d.services.map((service, i) => <li key={i}><span className={styles.number} aria-hidden="true">{String(i + 1).padStart(2, '0')}</span><div><h3>{service.name}</h3><p>{service.description}</p></div></li>)}</ul></section>
    {!!d.pricing?.length && <section className={styles.pricing} aria-labelledby="elite-pricing"><h2 id="elite-pricing">Cennik</h2><ul>{d.pricing.map(price => <li key={price.serviceIndex}><h3>{d.services[price.serviceIndex].name}</h3><p>{new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' }).format(price.amount / 100)}{price.unit?.trim() && <span> / {price.unit}</span>}</p></li>)}</ul></section>}
    {!!d.gallery?.length && <section className={styles.gallery} aria-labelledby="elite-gallery"><h2 id="elite-gallery">Galeria</h2><div>{d.gallery.map((media, i) => <figure key={i}>{image(media)}</figure>)}</div></section>}
    <section className={styles.contact} id="elite-contact" aria-labelledby="elite-contact-title"><h2 id="elite-contact-title">Kontakt</h2>{d.contact.area?.trim() && <p>{d.contact.area}</p>}<ul>
      {d.contact.email && <li><span>E-mail</span><a href={`mailto:${encodeURIComponent(d.contact.email)}`}>{d.contact.email}</a></li>}
      {d.contact.phone && <li><span>Telefon</span><a href={`tel:${d.contact.phone.replace(/[ ()-]/g, '')}`}>{d.contact.phone}</a></li>}
      {d.contact.website && <li><span>Strona internetowa</span><a href={d.contact.website} target="_blank" rel="noopener noreferrer">Odwiedź stronę <span aria-hidden="true">↗</span></a></li>}
    </ul></section>
  </article>;
}
