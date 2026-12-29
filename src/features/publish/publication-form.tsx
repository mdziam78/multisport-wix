'use client';
import { useRef,useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card,CardHeader,CardTitle,CardContent } from '@/components/ui/card';
import type { SiteDocument,Publication } from '@/features/sites/types';
import type { AddressVariant,PublicationStatus } from './types';
import { suggestSlug,validSlug,publicAddress,previewPublicOrigin } from './model';
import { validatePage } from '@/page-engine/document';
type History=Pick<Publication,'id'|'publication_number'|'published_at'>;
export function PublicationForm({initial,revision,payload,history,preview}:{initial:PublicationStatus;revision:number;payload:SiteDocument;history:History[];preview:boolean}){
  const router=useRouter(),[status,setStatus]=useState(initial),[slug,setSlug]=useState(initial.slug??''),[variant,setVariant]=useState<AddressVariant>(initial.variant),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[failed,setFailed]=useState(false),[rows,setRows]=useState(history),[hasMore,setHasMore]=useState(history.length===20);
  const [lastInitial,setLastInitial]=useState(initial);
  // Keep the result message across RSC refresh, while reconciling new server
  // props. Conditional render adjustment preserves the user's form selection.
  if(initial!==lastInitial){setLastInitial(initial);setStatus(initial);setRows(history);setHasMore(history.length===20);}
  const retry=useRef<{fingerprint:string;requestId:string}|null>(null);
  let url=status.slug&&status.available?publicAddress(status.slug,status.variant):null;
  if(url&&!preview)url=url.replace(previewPublicOrigin,'http://localhost:3000');
  const hero=payload.hero as {asset?:string}|undefined;
  const validated=validatePage(payload);
  const complete=validated.ok&&['power','balance','elite'].includes(validated.document.appearance.variant)&&hero?.asset?.startsWith('media:');
  const freeExtras=variant==='free'&&((Array.isArray(payload.pricing)&&payload.pricing.length>0)||(Array.isArray(payload.gallery)&&payload.gallery.length>0));
  const active=status.publication?.payload;
  const activeFreeExtras=variant==='free'&&((Array.isArray(active?.pricing)&&active.pricing.length>0)||(Array.isArray(active?.gallery)&&active.gallery.length>0));
  async function act(op:'reserve'|'publish'|'withdraw'|'variant'|'restore',publicationId=status.publication?.id??null){
    if(op==='restore'&&!window.confirm('Przywrócić tę wersję do draftu? Zastąpi zapisany draft. Aktualna publikacja pozostanie bez zmian.'))return;
    if(op==='withdraw'&&!window.confirm('Wycofać publikację? Jej adres i media przestaną być dostępne. Historia i draft pozostaną.'))return;
    if(op==='publish'&&!window.confirm('Opublikować wskazaną zapisaną wersję roboczą? Niezapisane pola formularzy nie zostaną opublikowane.'))return;
    if(op==='variant'&&!window.confirm('Zmienić wariant adresu aktualnej publikacji? Treść draftu nie zostanie opublikowana.'))return;
    setBusy(true);setMessage('');setFailed(false);
    const body={op,epoch:status.epoch,revision,licenseVersion:status.licenseVersion,variant,...(op==='reserve'?{slug}:{}),publicationId};
    const fingerprint=JSON.stringify(body);if(retry.current?.fingerprint!==fingerprint)retry.current={fingerprint,requestId:crypto.randomUUID()};
    try{
      const response=await fetch('/app/api/publication',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,requestId:retry.current.requestId})});
      const result=await response.json();if(!response.ok)throw new Error(result.message??'Nie wykonano operacji.');
      setStatus(result.status);setSlug(result.status.slug??'');setMessage(op==='restore'?'Przywrócono draft. Wymaga osobnej publikacji.':op==='reserve'?'Zarezerwowano adres. Nie opublikowano strony.':'Zaktualizowano stan publikacji.');retry.current=null;router.refresh();
    }catch(error){setFailed(true);setMessage(error instanceof Error?error.message:'Brak połączenia. Nie potwierdzono operacji; możesz ją bezpiecznie ponowić.');}finally{setBusy(false);}
  }
  async function more(){setBusy(true);try{const response=await fetch('/app/api/publication/history?before='+rows.at(-1)?.publication_number);const result=await response.json();if(!response.ok)throw new Error('Nie odczytano historii.');setRows([...rows,...result]);setHasMore(result.length===20);}catch{setFailed(true);setMessage('Nie odczytano starszych publikacji.');}finally{setBusy(false);}}
  return <Card><CardHeader><CardTitle>Publikacja strony</CardTitle></CardHeader><CardContent className="space-y-5">
    <p className="text-sm">Pakiet publikacji: <strong>{status.tier.toUpperCase()}</strong>{status.expiresAt&&` · do ${new Date(status.expiresAt).toLocaleString('pl-PL')}`}</p>
    <p className="text-sm">{status.available?`Aktywna publikacja nr ${status.publication?.publication_number}`:status.publication?'Publikacja niedostępna w tym wariancie. Dane i historia pozostają zapisane.':'Brak aktywnej publikacji.'}</p>
    <form onSubmit={e=>{e.preventDefault();void act('reserve');}} className="space-y-3"><label className="block text-sm font-semibold" htmlFor="publication-slug">Nazwa adresu (slug)</label><input id="publication-slug" value={slug} onChange={e=>setSlug(e.target.value)} disabled={busy||status.locked} maxLength={120} className="min-h-11 w-full rounded-md border border-input bg-card px-3 outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-describedby="slug-help"/><p id="slug-help" className="text-sm text-muted-foreground">3–40 znaków: małe litery, cyfry i pojedyncze myślniki. Po pierwszej publikacji nazwa jest niezmienna.</p>
      {!status.locked&&<div className="flex flex-wrap gap-2"><Button variant="outline" type="button" disabled={busy} onClick={()=>setSlug(suggestSlug(slug))}>Zastosuj normalizację</Button><Button type="submit" disabled={busy||!validSlug(slug)||slug===status.slug}>Zarezerwuj adres</Button></div>}
    </form>
    <div><label htmlFor="publication-variant" className="mb-2 block text-sm font-semibold">Wariant adresu</label><select id="publication-variant" value={variant} onChange={e=>setVariant(e.target.value as AddressVariant)} disabled={busy} className="min-h-11 w-full rounded-md border border-input bg-card px-3 outline-none focus-visible:ring-2 focus-visible:ring-ring"><option value="free">FREE — ścieżka</option><option value="pro" disabled={status.tier!=='pro'}>PRO — subdomena (w PREVIEW: ścieżka testowa)</option></select></div>
    {!complete&&<p className="text-sm">Do publikacji uzupełnij kompletny dokument, wybierz jeden z trzech szablonów i wgraj własne zdjęcie. <a className="underline" href="/app/edytuj">Otwórz edycję</a>.</p>}
    {freeExtras&&<p role="status" className="text-sm">Ten dokument zawiera cennik lub galerię wymagającą PRO. Nie usuniemy danych automatycznie.</p>}
    <div className="flex flex-wrap gap-3"><Button disabled={busy||!status.slug||!complete||freeExtras||(variant==='pro'&&status.tier!=='pro')} onClick={()=>void act('publish')}>{status.publication?'Opublikuj zmiany':'Opublikuj'}</Button>{status.available&&variant!==status.variant&&<Button variant="outline" disabled={busy||activeFreeExtras} onClick={()=>void act('variant')}>Zmień wariant adresu</Button>}{!status.available&&status.publication&&status.tier==='pro'&&variant==='pro'&&<Button variant="outline" disabled={busy} onClick={()=>void act('variant')}>Aktywuj adres PRO</Button>}{status.publication&&<Button variant="outline" disabled={busy} onClick={()=>void act('withdraw')}>Wycofaj publikację</Button>}</div>
    {busy&&<p role="status">Trwa operacja…</p>}{message&&<p role={failed?'alert':'status'} className="text-sm">{message}</p>}{failed&&<a href="/app" className="block py-2 text-sm underline">Odśwież aktualny stan</a>}
    {url&&<section aria-label="Adres i kod QR" className="space-y-3 border-t border-border pt-4"><p className="text-sm font-bold">Adres testowy PREVIEW</p><p className="break-all text-sm">{url}</p><div className="flex flex-wrap gap-3"><a className="inline-block py-2 font-semibold underline" href={url} target="_blank" rel="noopener noreferrer">Otwórz stronę</a><Button variant="outline" disabled={busy} onClick={async()=>{try{await navigator.clipboard.writeText(url);setFailed(false);setMessage('Skopiowano adres.');}catch{setFailed(true);setMessage('Nie skopiowano adresu. Możesz zaznaczyć go ręcznie.');}}}>Kopiuj adres</Button></div>
      {/* Authenticated same-origin PNG; never sent to an external QR service. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={'/app/api/publication/qr?epoch='+status.epoch} width={240} height={240} alt="Testowy kod QR PREVIEW do aktywnej publikacji" className="h-auto max-w-full"/>
      <a className="inline-block py-2 text-sm font-semibold underline" href="/app/api/publication/qr?download=1">Pobierz kod QR PREVIEW</a>
    </section>}
    <section aria-labelledby="publication-history" className="border-t border-border pt-4"><h2 id="publication-history" className="font-semibold">Historia publikacji</h2>{!rows.length?<p className="mt-2 text-sm">Nie masz jeszcze publikacji.</p>:<ul className="mt-3 space-y-3">{rows.map(p=><li key={p.id} className="space-y-2 border-b border-border pb-3"><p className="text-sm">Wersja {p.publication_number} · <time dateTime={p.published_at}>{new Date(p.published_at).toLocaleString('pl-PL')}</time></p><Button variant="outline" disabled={busy} onClick={()=>void act('restore',p.id)}>Przywróć wersję {p.publication_number} do draftu</Button></li>)}</ul>}{hasMore&&<Button variant="outline" disabled={busy} onClick={()=>void more()}>Pokaż starsze publikacje</Button>}</section>
  </CardContent></Card>;
}
