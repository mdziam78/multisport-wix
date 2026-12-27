import { validatePage } from '@/page-engine/document';
import { PageRenderer } from '@/page-engine/renderer';
import { listMedia,ownerResolver } from '@/features/media/server';
import { missingFields } from './model';
export async function SavedPreview({payload}:{payload:unknown}){
  const result=validatePage(payload);
  if(!result.ok)return <section className="mx-auto max-w-3xl p-6"><h1 className="text-2xl font-bold">Dokument nie jest gotowy do podglądu</h1><p className="my-3">Uzupełnij wymagane pola. Nie wyświetlamy przykładowej firmy.</p><ul>{missingFields(payload).map(m=><li key={m.label}><a className="inline-block py-2 underline" href={'/app/edytuj?step='+m.step}>{m.label}</a></li>)}</ul></section>;
  const needsMedia=JSON.stringify(payload).includes('media:');
  return <PageRenderer document={result.document} resolveMedia={needsMedia?ownerResolver(await listMedia()):undefined}/>;
}
