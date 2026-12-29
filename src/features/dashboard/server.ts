import "server-only";
import { getOwnedSite } from "@/features/sites/server";
import { publicationStatus } from '@/features/publish/server';
import { SiteError } from "@/features/sites/validation";

export async function getDashboardSite() {
  try {
    const owned = await getOwnedSite();
    if (!owned) return { state: "empty" as const };
    // The owner retains private history after a PRO revoke; the anonymous
    // projection is deliberately unavailable then and is not dashboard data.
    const publishing=await publicationStatus();
    const publication=publishing?.publication??null;
    if (owned.site.active_publication_id && publication?.id !== owned.site.active_publication_id) return { state: "error" as const };
    return { state: "ready" as const, owned, publication, publishing };
  } catch (error) {
    if (error instanceof SiteError) return { state: "error" as const };
    throw error;
  }
}
