import { validatePage } from './document';
import { PageRenderer } from './renderer';
import type { MediaResolver } from './renderer';
export function DocumentPreview({ payload, resolveMedia }: { payload: unknown; resolveMedia?: MediaResolver }) {
  const result = validatePage(payload);
  if (!result.ok) return <section className="mx-auto max-w-3xl p-6" aria-label="Diagnostyka dokumentu"><h1 className="text-2xl font-bold">Dokument nie jest gotowy do podglądu</h1><p className="my-4">Uzupełnij dokument w obsługiwanej wersji. Nie zmieniono zapisanych danych.</p><ul>{result.issues.map((e,i)=><li key={i}><code>{e.path || '/'} ({e.code})</code>: {e.message}</li>)}</ul></section>;
  return <PageRenderer document={result.document} resolveMedia={resolveMedia} />;
}
