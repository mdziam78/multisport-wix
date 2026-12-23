import { notFound } from 'next/navigation';
import { isDevelopmentSurface } from '@/lib/development-surface';
import { DocumentPreview } from '@/page-engine/preview';
import { minimalExample, fullExample } from '@/page-engine/examples';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Silnik strony — podgląd techniczny', robots: { index: false, follow: false } };
export default async function EnginePage({ searchParams }: { searchParams: Promise<{ example?: string }> }) {
  if (!isDevelopmentSurface()) notFound();
  const { example = 'minimal' } = await searchParams;
  if (!['minimal', 'full', 'invalid', 'legacy', 'xss'].includes(example)) notFound();
  const payload = example === 'full' ? fullExample : example === 'invalid' ? {} : example === 'legacy' ? { _test: 'MS-03-02' } : example === 'xss' ? { ...minimalExample, business: { ...minimalExample.business, name: '<script>alert(1)</script>' } } : minimalExample;
  return <main className="energy min-h-screen bg-background text-foreground"><aside className="mx-auto max-w-6xl border-b border-border p-6"><p className="font-bold">Podgląd techniczny — dane i zdjęcie demonstracyjne</p><p className="my-2">Wariant referencyjny. To nie jest strona firmy ani gotowy szablon komercyjny.</p><nav aria-label="Przykłady silnika" className="flex flex-wrap gap-5"><a href="?example=minimal">Minimum</a><a href="?example=full">Pełny dokument</a><a href="?example=invalid">Brak wymaganych pól</a><a href="?example=legacy">Starsza treść</a><a href="?example=xss">Tekst ze znacznikami</a></nav></aside><DocumentPreview payload={payload} /></main>;
}
