import "server-only";
import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import { unstable_noStore as noStore } from "next/cache";
import { getIdentity } from "@/features/auth/identity";
import { actionOrigin } from "@/features/auth/origin";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/config";
import type { SiteDatabase, SiteDocument } from "./types";
import { SiteError, uuid, revision, document, databaseError } from "./validation";
import { validatePage } from "@/page-engine/document";

async function ownedClient(write = false): Promise<SupabaseClient<SiteDatabase>> {
  noStore();
  if (write) await actionOrigin();
  if (!(await getIdentity(!write))) throw new SiteError("unauthorized");
  // Read-only calls never create a site. Every RPC independently enforces RLS.
  return createClient<SiteDatabase>({ readOnly: !write, useSession: true });
}
export async function getOwnedSite() {
  const client = await ownedClient();
  const { data, error } = await client.rpc("site_get"); databaseError(error); return data;
}
export async function createOwnedSite() {
  const client = await ownedClient(true);
  const { data, error } = await client.rpc("site_create"); databaseError(error); return data;
}
export async function saveDraft(siteId: string, expectedRevision: number, payload: SiteDocument, formatVersion = 1) {
  uuid(siteId); revision(expectedRevision); document(payload, formatVersion);
  if (!validatePage(payload, 'draft').ok) throw new SiteError('invalid');
  const client = await ownedClient(true);
  const { data, error } = await client.rpc("site_save_draft", {
    p_site_id: siteId, p_expected_revision: expectedRevision, p_format_version: formatVersion, p_payload: payload,
  }); databaseError(error); return data;
}
export async function publishDraft(siteId: string, expectedRevision: number) {
  uuid(siteId); revision(expectedRevision);
  const client = await ownedClient(true);
  const { data, error } = await client.rpc("site_publish", { p_site_id: siteId, p_expected_revision: expectedRevision });
  databaseError(error); return data;
}
export async function restorePublication(siteId: string, publicationId: string, expectedRevision: number) {
  uuid(siteId); uuid(publicationId); revision(expectedRevision);
  const client = await ownedClient(true);
  const { data, error } = await client.rpc("site_restore", { p_site_id: siteId, p_publication_id: publicationId, p_expected_revision: expectedRevision });
  databaseError(error); return data;
}
export async function withdrawPublication(siteId: string, expectedPublicationId: string) {
  uuid(siteId); uuid(expectedPublicationId);
  const client = await ownedClient(true);
  const { data, error } = await client.rpc("site_withdraw", { p_site_id: siteId, p_expected_publication_id: expectedPublicationId });
  databaseError(error); return data;
}
export async function getPublicationHistory(siteId: string, before: number | null = null, limit = 20) {
  uuid(siteId); if (before !== null) revision(before);
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new SiteError("invalid");
  const client = await ownedClient();
  const { data, error } = await client.rpc("site_history", { p_site_id: siteId, p_before_number: before, p_limit: limit });
  databaseError(error); return data;
}
export async function getCurrentPublication(siteId: string) {
  uuid(siteId); noStore();
  const { url, publishableKey } = getSupabaseConfig();
  // Dedicated anonymous request: no cookies, no persisted session, no owner
  // client reuse and no fallback to private draft/history.
  const client = createSupabaseClient<SiteDatabase>(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
  const { data, error } = await client.rpc("site_current_publication", { p_site_id: siteId });
  databaseError(error); return data;
}
