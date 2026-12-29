import type { campaignConfig } from './model';
import styles from './public.module.css';
type Campaign=Parameters<typeof campaignConfig>[0] & {graphic:string;heading:string;description:string;cta:string;url:string};
export function FreeFooter({campaign}:{campaign:Campaign|null}){
  return <aside className={styles.platform} aria-label="Multisport">
    {campaign&&<section className={styles.ad} aria-label="Reklama"><div className={styles.graphic}>{campaign.graphic==='demo-gym-v1'?
      // This is an existing licensed platform asset, never a document URL.
      // eslint-disable-next-line @next/next/no-img-element
      <img src="/page-engine-media/gym.jpg" width={1200} height={800} alt={'Grafika kampanii: '+campaign.heading}/>
      :<svg aria-hidden="true" width="96" height="76" viewBox="0 0 48 38" fill="none"><path d="M14 3H23L9 29H0L14 3ZM27 3H36L22 29H13L27 3ZM40 3H48L29 37H20L40 3Z" fill="currentColor"/></svg>}</div><div><p className={styles.label}>REKLAMA</p><h2>{campaign.heading}</h2><p>{campaign.description}</p><a className={styles.cta} href={campaign.url} target="_blank" rel="sponsored noopener noreferrer">{campaign.cta} <span aria-hidden="true">↗</span></a></div></section>}
    <p className={styles.brand}>Strona stworzona w <a href="https://www.multisport.pl/" rel="noopener noreferrer">Multisport</a></p>
  </aside>;
}
