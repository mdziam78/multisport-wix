export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
export type SiteDocument = { [key: string]: Json };
export type Site = {
  id: string;
  owner_id: string;
  active_publication_id: string | null;
  created_at: string;
  updated_at: string;
};
export type Draft = {
  site_id: string;
  format_version: 1;
  payload: SiteDocument;
  revision: number;
  updated_at: string;
};
export type Publication = {
  id: string;
  site_id: string;
  publication_number: number;
  source_draft_revision: number;
  format_version: 1;
  payload: SiteDocument;
  published_at: string;
};
export type PublicPublication = Omit<Publication, "source_draft_revision">;
export type OwnedSite = { site: Site; draft: Draft };
export type OwnerMedia = { id: string; object_key: string; state: 'pending' | 'ready' | 'deleting'; mime: string | null; width: number | null; height: number | null; bytes: number; created_at: string };

/** Only the exposed RPC schema. Storage tables are deliberately not exposed. */
export type SiteDatabase = {
  public: {
    Tables: Record<string, never>;
    Views: Record<string, never>;
    Functions: {
      publication_status: { Args: Record<string, never>; Returns: import('../publish/types').PublicationStatus | null };
      publication_command: { Args: { p_op: string; p_expected_state: number; p_expected_revision: number; p_expected_license: number; p_request: string; p_variant: string; p_slug?: string; p_expected_publication: string | null }; Returns: import('../publish/types').PublicationStatus | { error: string } };
      publication_resolve: { Args: { p_slug: string }; Returns: import('../publish/types').PublicPage | null };
      publication_campaign: { Args: { p_slug: string }; Returns: Json | null };
      builder_save: { Args: { p_expected_revision: number; p_payload: SiteDocument }; Returns: OwnedSite };
      media_list: { Args: Record<string, never>; Returns: OwnerMedia[] };
      media_mutate: { Args: { p_op: string; p_id?: string; p_meta?: Json }; Returns: OwnerMedia };
      media_current: { Args: { p_site_id: string; p_id: string }; Returns: OwnerMedia | null };
      site_create: { Args: Record<string, never>; Returns: Site };
      site_get: { Args: Record<string, never>; Returns: OwnedSite | null };
      site_save_draft: { Args: { p_site_id: string; p_expected_revision: number; p_format_version: number; p_payload: SiteDocument }; Returns: Draft };
      site_publish: { Args: { p_site_id: string; p_expected_revision: number }; Returns: Publication };
      site_restore: { Args: { p_site_id: string; p_publication_id: string; p_expected_revision: number }; Returns: Draft };
      site_withdraw: { Args: { p_site_id: string; p_expected_publication_id: string }; Returns: Site };
      site_history: { Args: { p_site_id: string; p_before_number?: number | null; p_limit?: number }; Returns: Publication[] };
      site_current_publication: { Args: { p_site_id: string }; Returns: PublicPublication | null };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
