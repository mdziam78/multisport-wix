import { notFound } from 'next/navigation';
import { requireIdentity } from '@/features/auth/identity';
import { getOwnedSite, getCurrentPublication } from '@/features/sites/server';
import { SavedPreview } from '@/features/builder/saved-preview';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Podgląd własnej strony', robots: { index: false, follow: false } };
export default async function OwnPreview({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireIdentity();
  const params = await searchParams;
  if (Object.keys(params).some(k => k !== 'source')) notFound();
  const source = params.source ?? 'draft';
  if (source !== 'draft' && source !== 'published') notFound();
  const owned = await getOwnedSite();
  if (!owned) return <main className="energy p-6"><h1>Nie masz jeszcze strony</h1><p>Podgląd nie tworzy strony ani draftu.</p></main>;
  const publication = source === 'published' ? await getCurrentPublication(owned.site.id) : null;
  return <main className="energy min-h-screen bg-background text-foreground"><aside className="mx-auto max-w-6xl border-b border-border p-6"><p className="font-bold">Podgląd techniczny — {source === 'draft' ? `draft, rewizja ${owned.draft.revision}` : publication ? `publikacja nr ${publication.publication_number}` : 'brak publikacji'}</p><p>{source==='draft'?'Podgląd zapisanego prywatnego draftu. Niezapisane zmiany nie są tu widoczne.':'Podgląd aktualnej publikacji.'}</p><nav aria-label="Źródło podglądu" className="mt-3 flex flex-wrap gap-5"><a href="?source=draft">Draft</a><a href="?source=published">Aktualna publikacja</a><a href="/app">Moje konto</a></nav></aside>{source === 'published' && !publication ? <section className="p-6"><h1>Brak publikacji</h1><p>Nie zastępujemy publikacji prywatnym draftem.</p></section> : <SavedPreview payload={source === 'draft' ? owned.draft.payload : publication?.payload} />}</main>;
}
