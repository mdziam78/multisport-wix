import { notFound } from 'next/navigation';
import { isDevelopmentSurface } from '@/lib/development-surface';
import { DocumentPreview } from '@/page-engine/preview';
import { minimalExample, fullExample } from '@/page-engine/examples';
import { isPowerPalette, powerPalettes } from '@/page-engine/appearance.mjs';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'POWER — podgląd szablonu', robots: { index: false, follow: false } };
export default async function PowerCatalog({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!isDevelopmentSurface()) notFound();
  const params = await searchParams;
  if (Object.keys(params).some(k => !['palette','example'].includes(k))) notFound();
  const palette = params.palette ?? 'lime', example = params.example ?? 'full';
  if (!isPowerPalette(palette) || !['minimal','full'].includes(String(example)) || Array.isArray(example)) notFound();
  const payload = { ...(example === 'full' ? fullExample : minimalExample), appearance: { variant: 'power', color: palette } };
  return <main><aside className="energy bg-background px-5 py-6 text-foreground"><p className="font-bold">POWER — dane i zdjęcie demonstracyjne</p><p className="mt-1 mb-4 text-sm">Podgląd szablonu. To nie jest publiczna strona firmy ani zapis Twojego draftu.</p><nav aria-label="Palety POWER" className="flex flex-wrap gap-3">{Object.entries(powerPalettes).map(([id, p]) => <a key={id} href={`?palette=${id}&example=${example}`} aria-current={id === palette ? 'page' : undefined} className="rounded border border-border bg-card px-4 py-2 font-semibold underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring">{p.name}</a>)}</nav></aside><DocumentPreview payload={payload} /></main>;
}
