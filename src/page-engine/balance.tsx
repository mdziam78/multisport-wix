import type { CSSProperties } from 'react';
import '@fontsource-variable/manrope';
import type { PageDocument, PageImage } from './document';
import type { MediaResolver } from './renderer';
import { balancePalettes } from './appearance.mjs';
import styles from './balance.module.css';

export function BalanceRenderer({ document: d, resolveMedia }: { document: PageDocument & { appearance: { variant: 'balance'; color: keyof typeof balancePalettes } }; resolveMedia: MediaResolver }) {
  const palette = balancePalettes[d.appearance.color];
  const tokens = { '--balance-accent': palette.accent, '--balance-ink': palette.ink, '--balance-focus': palette.highlight } as CSSProperties;
  function image(media: PageImage, eager = false) {
    const asset = resolveMedia(media.asset);
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={asset.src} width={asset.width} height={asset.height} alt={media.alt} loading={eager ? 'eager' : 'lazy'} />;
  }
  return <article className={styles.balance} style={tokens} data-template="balance" data-palette={d.appearance.color} aria-label="Strona BALANCE">
    <a className={styles.skip} href="#balance-contact">Przejdź do kontaktu</a>
    <header className={styles.header}>
      <a className={styles.brand} href="#balance-hero">{d.logo && <span className={styles.logo}>{image(d.logo)}</span>}<span>{d.business.name}</span></a>
      <nav aria-label="Nawigacja strony"><a href="#balance-offer">Oferta</a><a href="#balance-contact">Kontakt</a></nav>
    </header>
    <section className={styles.hero} id="balance-hero" aria-labelledby="balance-title">
      <div className={styles.heroCopy}><span className={styles.leaf} aria-hidden="true" /><h1 id="balance-title">{d.business.name}</h1><p>{d.business.summary}</p><a className={styles.cta} href="#balance-contact">Skontaktuj się <span aria-hidden="true">↗</span></a></div>
      <figure className={styles.heroImage}>{image(d.hero, true)}</figure>
    </section>
    {d.about?.trim() && <section className={styles.about} aria-labelledby="balance-about"><h2 id="balance-about">O mnie / nas</h2><p>{d.about}</p></section>}
    <section className={styles.offer} id="balance-offer" aria-labelledby="balance-offer-title"><h2 id="balance-offer-title">Oferta</h2><ul>{d.services.map((service, i) => <li key={i}><span className={styles.number} aria-hidden="true">{String(i + 1).padStart(2, '0')}</span><h3>{service.name}</h3><p>{service.description}</p></li>)}</ul></section>
    {!!d.pricing?.length && <section className={styles.pricing} aria-labelledby="balance-pricing"><h2 id="balance-pricing">Cennik</h2><ul>{d.pricing.map(price => <li key={price.serviceIndex}><h3>{d.services[price.serviceIndex].name}</h3><p>{new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' }).format(price.amount / 100)}{price.unit?.trim() && <span> / {price.unit}</span>}</p></li>)}</ul></section>}
    {!!d.gallery?.length && <section className={styles.gallery} aria-labelledby="balance-gallery"><h2 id="balance-gallery">Galeria</h2><div>{d.gallery.map((media, i) => <figure key={i}>{image(media)}</figure>)}</div></section>}
    <section className={styles.contact} id="balance-contact" aria-labelledby="balance-contact-title"><div><h2 id="balance-contact-title">Kontakt</h2>{d.contact.area?.trim() && <p>{d.contact.area}</p>}</div><ul>
      {d.contact.email && <li><span>E-mail</span><a href={`mailto:${encodeURIComponent(d.contact.email)}`}>{d.contact.email}</a></li>}
      {d.contact.phone && <li><span>Telefon</span><a href={`tel:${d.contact.phone.replace(/[ ()-]/g, '')}`}>{d.contact.phone}</a></li>}
      {d.contact.website && <li><span>Strona internetowa</span><a href={d.contact.website} target="_blank" rel="noopener noreferrer">Odwiedź stronę <span aria-hidden="true">↗</span></a></li>}
    </ul></section>
  </article>;
}
