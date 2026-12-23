import "server-only";
import { getOwnedSite, getCurrentPublication } from "@/features/sites/server";
import { SiteError } from "@/features/sites/validation";

export async function getDashboardSite() {
  try {
    const owned = await getOwnedSite();
    if (!owned) return { state: "empty" as const };
    const publication = owned.site.active_publication_id ? await getCurrentPublication(owned.site.id) : null;
    if (owned.site.active_publication_id && publication?.id !== owned.site.active_publication_id) return { state: "error" as const };
    return { state: "ready" as const, owned, publication };
  } catch (error) {
    if (error instanceof SiteError) return { state: "error" as const };
    throw error;
  }
}
