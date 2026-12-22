-- Cover the complete composite FK for pointer checks and deletion protection.
-- The existing sites PK covers only id, not the publication component.
create index sites_active_publication_same_site_idx
  on site_data.sites(id, active_publication_id);
