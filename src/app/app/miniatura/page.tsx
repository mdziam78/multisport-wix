import "@fontsource-variable/manrope";
import { requireIdentity } from "@/features/auth/identity";
import { getOwnedSite } from "@/features/sites/server";
import { validatePage } from "@/page-engine/document";
import { SavedPreview } from "@/features/builder/saved-preview";
export const dynamic = "force-dynamic";
export const metadata = { title: "Podgląd własnej strony | Multisport", robots: { index: false, follow: false } };
export default async function OwnThumbnail() {
  await requireIdentity();
  const owned = await getOwnedSite();
  const result = validatePage(owned?.draft.payload);
  return <main className="energy energy-shell">{result.ok ? <SavedPreview payload={result.document} /> : <p>Podgląd niedostępny.</p>}</main>;
}
