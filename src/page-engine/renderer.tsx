import type { PageDocument, PageImage } from './document';
import { mediaManifest } from './schema.mjs';
import styles from './renderer.module.css';
import { PowerRenderer } from './power';
import { BalanceRenderer } from './balance';
import { EliteRenderer } from './elite';

export type MediaResolver = (id: PageImage['asset']) => { src: string; width: number; height: number };
export const staticMedia: MediaResolver = id => {
  if (id !== 'demo-gym-v1') throw new Error('Owner media requires an authorized resolver');
  return mediaManifest.assets[id];
};
export function PageRenderer({ document: d, resolveMedia = staticMedia }: { document: PageDocument; resolveMedia?: MediaResolver }) {
  if (d.appearance.variant === 'power') return <PowerRenderer document={{ ...d, appearance: d.appearance }} resolveMedia={resolveMedia} />;
  if (d.appearance.variant === 'balance') return <BalanceRenderer document={{ ...d, appearance: d.appearance }} resolveMedia={resolveMedia} />;
  if (d.appearance.variant === 'elite') return <EliteRenderer document={{ ...d, appearance: d.appearance }} resolveMedia={resolveMedia} />;
  return <ReferenceRenderer document={d} resolveMedia={resolveMedia} />;
}
function ReferenceRenderer({ document: d, resolveMedia }: { document: PageDocument; resolveMedia: MediaResolver }) {
  function image(media: PageImage, eager = false) {
    const asset = resolveMedia(media.asset);
    // Sources only come from the trusted resolver, never from document URLs.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={asset.src} width={asset.width} height={asset.height} alt={media.alt} loading={eager ? 'eager' : 'lazy'} />;
  }
  const c = d.contact;
  return <article className={styles.page} aria-label="Podgląd dokumentu strony">
    <a className={styles.skip} href="#page-contact">Przejdź do kontaktu</a>
    <header className={styles.hero}>
      <div>{d.logo && <div className={styles.logo}>{image(d.logo)}</div>}
        <p className={styles.eyebrow}>Oferta i kontakt</p><h1>{d.business.name}</h1><p>{d.business.summary}</p>
        <a className={styles.cta} href="#page-contact">Skontaktuj się</a>
      </div>{image(d.hero, true)}
    </header>
    {d.about?.trim() && <section><h2>O mnie / nas</h2><p>{d.about}</p></section>}
    <section><h2>Oferta</h2><ul className={styles.grid}>{d.services.map((s, i) => <li key={i}><h3>{s.name}</h3><p>{s.description}</p></li>)}</ul></section>
    {!!d.pricing?.length && <section><h2>Cennik</h2><ul className={styles.grid}>{d.pricing.map(p => <li key={p.serviceIndex}><h3>{d.services[p.serviceIndex].name}</h3><p>{new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' }).format(p.amount / 100)}{p.unit?.trim() && ` / ${p.unit}`}</p></li>)}</ul></section>}
    {!!d.gallery?.length && <section><h2>Galeria</h2><div className={styles.grid}>{d.gallery.map((m, i) => <figure key={i}>{image(m)}</figure>)}</div></section>}
    <section id="page-contact"><h2>Kontakt</h2>{c.area?.trim() && <p>{c.area}</p>}<ul className={styles.contacts}>
      {c.email && <li><a href={`mailto:${encodeURIComponent(c.email)}`}>{c.email}</a></li>}
      {c.phone && <li><a href={`tel:${c.phone.replace(/[ ()-]/g, '')}`}>{c.phone}</a></li>}
      {c.website && <li><a href={c.website} target="_blank" rel="noopener noreferrer">Odwiedź stronę</a></li>}
    </ul></section>
  </article>;
}
