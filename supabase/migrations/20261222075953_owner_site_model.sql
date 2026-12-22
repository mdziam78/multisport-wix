-- MS-03-02: private storage, RLS-preserving capability roles, atomic RPCs.
-- No Auth configuration changes, user creation, credentials or seed data.
create role ms_site_owner nologin nosuperuser nocreatedb nocreaterole noinherit nobypassrls;
create role ms_site_reader nologin nosuperuser nocreatedb nocreaterole noinherit nobypassrls;
create schema site_data;
revoke all on schema site_data from public, anon, authenticated, service_role;
grant usage on schema site_data to ms_site_owner, ms_site_reader, authenticated, anon;
-- auth.uid() already has PUBLIC EXECUTE in this Supabase baseline; this
-- migration does not broaden permissions of any managed Auth helper/schema.
-- Only identity eligibility; no email addresses or other Auth records returned.
grant select (id, email_confirmed_at, is_anonymous) on auth.users to ms_site_owner;
-- Auth users itself has RLS. This capability may inspect only its caller's
-- eligibility, never other accounts; no policy/grants for API roles are changed.
create policy ms_site_owner_current_identity on auth.users for select to ms_site_owner
  using (id = (select auth.uid()));
-- Resolve managed Auth object names at view creation, not at runtime. The
-- caller needs only this private view's schema; underlying column grants and
-- Auth RLS still apply through security_invoker. No Auth schema USAGE needed.
create view site_data.current_owner_identity with (security_invoker = true, security_barrier = true) as
  select u.id from auth.users u
  where u.id = (select auth.uid()) and u.email_confirmed_at is not null and u.is_anonymous is not true;
revoke all on site_data.current_owner_identity from public,anon,authenticated,service_role;
grant select on site_data.current_owner_identity to ms_site_owner;

create table site_data.sites (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete restrict,
  active_publication_id uuid,
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp()
);
create table site_data.site_drafts (
  site_id uuid primary key references site_data.sites(id) on delete restrict,
  format_version integer not null default 1 check (format_version = 1),
  payload jsonb not null default '{}'::jsonb check (
    jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 262144
  ),
  revision bigint not null default 1 check (revision between 1 and 9007199254740991),
  updated_at timestamptz not null default clock_timestamp()
);
create table site_data.site_publications (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references site_data.sites(id) on delete restrict,
  publication_number bigint not null check (publication_number between 1 and 9007199254740991),
  source_draft_revision bigint not null check (source_draft_revision between 1 and 9007199254740991),
  format_version integer not null check (format_version = 1),
  payload jsonb not null check (
    jsonb_typeof(payload) = 'object' and payload <> '{}'::jsonb
    and octet_length(payload::text) <= 262144
  ),
  published_at timestamptz not null default clock_timestamp(),
  unique(site_id, publication_number),
  unique(site_id, source_draft_revision),
  unique(site_id, id)
);
alter table site_data.sites add constraint sites_active_publication_same_site
  foreign key (id, active_publication_id)
  references site_data.site_publications(site_id, id) on delete restrict;

alter table site_data.sites enable row level security;
alter table site_data.sites force row level security;
alter table site_data.site_drafts enable row level security;
alter table site_data.site_drafts force row level security;
alter table site_data.site_publications enable row level security;
alter table site_data.site_publications force row level security;
revoke all on all tables in schema site_data from public, anon, authenticated, service_role;
grant select, insert, update on site_data.sites, site_data.site_drafts to ms_site_owner;
grant select, insert on site_data.site_publications to ms_site_owner;
grant select(id, active_publication_id) on site_data.sites to ms_site_reader;
grant select(id, site_id, publication_number, format_version, payload, published_at)
  on site_data.site_publications to ms_site_reader;

create function site_data.owner_uid() returns uuid
language sql stable security invoker set search_path = '' as $$
  select id from site_data.current_owner_identity
$$;
create function site_data.require_owner() returns uuid
language plpgsql stable security invoker set search_path = '' as $$
declare v_uid uuid := site_data.owner_uid();
begin
  if v_uid is null then raise exception using errcode = '42501', message = 'site_not_authorized'; end if;
  return v_uid;
end $$;

create policy sites_owner_select on site_data.sites for select to ms_site_owner
  using (owner_id = (select site_data.owner_uid()));
create policy sites_owner_insert on site_data.sites for insert to ms_site_owner
  with check (owner_id = (select site_data.owner_uid()));
create policy sites_owner_update on site_data.sites for update to ms_site_owner
  using (owner_id = (select site_data.owner_uid()))
  with check (owner_id = (select site_data.owner_uid()));
create policy sites_public_pointer on site_data.sites for select to ms_site_reader
  using (active_publication_id is not null);
create policy drafts_owner_select on site_data.site_drafts for select to ms_site_owner
  using (exists(select 1 from site_data.sites s where s.id = site_id));
create policy drafts_owner_insert on site_data.site_drafts for insert to ms_site_owner
  with check (exists(select 1 from site_data.sites s where s.id = site_id));
create policy drafts_owner_update on site_data.site_drafts for update to ms_site_owner
  using (exists(select 1 from site_data.sites s where s.id = site_id))
  with check (exists(select 1 from site_data.sites s where s.id = site_id));
create policy publications_owner_select on site_data.site_publications for select to ms_site_owner
  using (exists(select 1 from site_data.sites s where s.id = site_id));
create policy publications_owner_insert on site_data.site_publications for insert to ms_site_owner
  with check (exists(select 1 from site_data.sites s where s.id = site_id));
create policy publications_current_only on site_data.site_publications for select to ms_site_reader
  using (exists(select 1 from site_data.sites s
    where s.id = site_publications.site_id and s.active_publication_id = site_publications.id));

-- Guards apply even if a future grant accidentally enables direct writes.
create function site_data.guard_identity() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if tg_table_name = 'sites' then
    if new.id <> old.id or new.owner_id <> old.owner_id or new.created_at <> old.created_at then
      raise exception using errcode = '42501', message = 'site_identity_immutable';
    end if;
  elsif new.site_id <> old.site_id then
    raise exception using errcode = '42501', message = 'site_identity_immutable';
  end if;
  return new;
end $$;
create trigger sites_identity_immutable before update on site_data.sites
  for each row execute function site_data.guard_identity();
create trigger drafts_identity_immutable before update on site_data.site_drafts
  for each row execute function site_data.guard_identity();
create function site_data.guard_publication() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  raise exception using errcode = '42501', message = 'site_publication_immutable';
end $$;
create trigger publications_immutable before update or delete on site_data.site_publications
  for each row execute function site_data.guard_publication();

-- Every writer locks sites first, then its single draft. No network calls.
create function site_data.create_site() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare v_site site_data.sites;
begin
  insert into site_data.sites(owner_id) values(site_data.require_owner())
    on conflict(owner_id) do nothing;
  select * into strict v_site from site_data.sites where owner_id = site_data.require_owner() for update;
  insert into site_data.site_drafts(site_id) values(v_site.id) on conflict(site_id) do nothing;
  return to_jsonb(v_site);
end $$;
create function site_data.get_site() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := site_data.require_owner(); v_result jsonb;
begin
  select jsonb_build_object('site',to_jsonb(s),'draft',to_jsonb(d)) into v_result
    from site_data.sites s join site_data.site_drafts d on d.site_id = s.id where s.owner_id = v_uid;
  return v_result;
end $$;
create function site_data.save_draft(p_site_id uuid, p_expected_revision bigint, p_format_version integer, p_payload jsonb)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare v_draft site_data.site_drafts;
begin
  perform site_data.require_owner();
  perform 1 from site_data.sites where id = p_site_id for update;
  if not found then raise exception using errcode = 'P0002', message = 'site_not_found'; end if;
  if p_expected_revision is null or p_expected_revision < 1 or p_format_version is distinct from 1
    or p_payload is null or jsonb_typeof(p_payload) <> 'object' or octet_length(p_payload::text) > 262144 then
    raise exception using errcode = '22023', message = 'site_invalid_document';
  end if;
  update site_data.site_drafts set payload = p_payload, format_version = p_format_version,
    revision = revision + 1, updated_at = clock_timestamp()
    where site_id = p_site_id and revision = p_expected_revision returning * into v_draft;
  if not found then raise exception using errcode = '40001', message = 'site_revision_conflict'; end if;
  update site_data.sites set updated_at = v_draft.updated_at where id = p_site_id;
  return to_jsonb(v_draft);
end $$;
create function site_data.publish(p_site_id uuid, p_expected_revision bigint) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare v_draft site_data.site_drafts; v_publication site_data.site_publications; v_number bigint;
begin
  perform site_data.require_owner();
  perform 1 from site_data.sites where id = p_site_id for update;
  if not found then raise exception using errcode = 'P0002', message = 'site_not_found'; end if;
  select * into strict v_draft from site_data.site_drafts where site_id = p_site_id for update;
  if p_expected_revision is null or v_draft.revision <> p_expected_revision then
    raise exception using errcode = '40001', message = 'site_revision_conflict';
  end if;
  if v_draft.payload = '{}'::jsonb then
    raise exception using errcode = '22023', message = 'site_empty_publication';
  end if;
  select * into v_publication from site_data.site_publications
    where site_id = p_site_id and source_draft_revision = p_expected_revision;
  if not found then
    select coalesce(max(publication_number),0)+1 into v_number
      from site_data.site_publications where site_id = p_site_id;
    insert into site_data.site_publications(site_id,publication_number,source_draft_revision,format_version,payload)
      values(p_site_id,v_number,v_draft.revision,v_draft.format_version,v_draft.payload) returning * into v_publication;
  end if;
  update site_data.sites set active_publication_id = v_publication.id, updated_at = clock_timestamp() where id = p_site_id;
  return to_jsonb(v_publication);
end $$;
create function site_data.restore(p_site_id uuid,p_publication_id uuid,p_expected_revision bigint) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare v_publication site_data.site_publications; v_draft site_data.site_drafts;
begin
  perform site_data.require_owner();
  perform 1 from site_data.sites where id = p_site_id for update;
  if not found then raise exception using errcode = 'P0002', message = 'site_not_found'; end if;
  select * into v_publication from site_data.site_publications where site_id = p_site_id and id = p_publication_id;
  if not found then raise exception using errcode = 'P0002', message = 'site_not_found'; end if;
  update site_data.site_drafts set payload = v_publication.payload, format_version = v_publication.format_version,
    revision = revision + 1, updated_at = clock_timestamp()
    where site_id = p_site_id and revision = p_expected_revision returning * into v_draft;
  if not found then raise exception using errcode = '40001', message = 'site_revision_conflict'; end if;
  update site_data.sites set updated_at = v_draft.updated_at where id = p_site_id;
  return to_jsonb(v_draft);
end $$;
create function site_data.withdraw(p_site_id uuid,p_expected_publication_id uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare v_site site_data.sites;
begin
  perform site_data.require_owner();
  select * into v_site from site_data.sites where id = p_site_id for update;
  if not found then raise exception using errcode = 'P0002', message = 'site_not_found'; end if;
  -- Null pointer is an idempotent retry; a different live pointer is a conflict.
  if v_site.active_publication_id is not null then
    if p_expected_publication_id is null or v_site.active_publication_id <> p_expected_publication_id then
      raise exception using errcode = '40001', message = 'site_publication_conflict';
    end if;
    update site_data.sites set active_publication_id = null, updated_at = clock_timestamp()
      where id = p_site_id returning * into v_site;
  end if;
  return to_jsonb(v_site);
end $$;
create function site_data.history(p_site_id uuid,p_before_number bigint,p_limit integer) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_result jsonb;
begin
  perform site_data.require_owner();
  if p_limit is null or p_limit < 1 or p_limit > 50 or (p_before_number is not null and p_before_number < 1) then
    raise exception using errcode = '22023', message = 'site_invalid_pagination';
  end if;
  perform 1 from site_data.sites where id = p_site_id;
  if not found then raise exception using errcode = 'P0002', message = 'site_not_found'; end if;
  select coalesce(jsonb_agg(to_jsonb(p) order by p.publication_number desc),'[]'::jsonb) into v_result from (
    select * from site_data.site_publications where site_id = p_site_id
      and (p_before_number is null or publication_number < p_before_number)
      order by publication_number desc limit p_limit
  ) p;
  return v_result;
end $$;
create function site_data.current_publication(p_site_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('site_id',p.site_id,'id',p.id,'publication_number',p.publication_number,
    'format_version',p.format_version,'payload',p.payload,'published_at',p.published_at)
  from site_data.sites s join site_data.site_publications p on p.site_id = s.id and p.id = s.active_publication_id
  where s.id = p_site_id
$$;

revoke all on all functions in schema site_data from public, anon, authenticated, service_role;
grant execute on function site_data.owner_uid(),site_data.require_owner(),site_data.guard_identity(),site_data.guard_publication()
  to ms_site_owner;
grant execute on function site_data.create_site(),site_data.get_site(),site_data.save_draft(uuid,bigint,integer,jsonb),
  site_data.publish(uuid,bigint),site_data.restore(uuid,uuid,bigint),site_data.withdraw(uuid,uuid),site_data.history(uuid,bigint,integer)
  to authenticated;
grant execute on function site_data.current_publication(uuid) to anon,authenticated;

-- Exposed invoker facades: no tables, secrets, dynamic SQL, list-all or owner argument.
create function public.site_create() returns jsonb language sql volatile security invoker set search_path = ''
  as $$ select site_data.create_site() $$;
create function public.site_get() returns jsonb language sql stable security invoker set search_path = ''
  as $$ select site_data.get_site() $$;
create function public.site_save_draft(p_site_id uuid,p_expected_revision bigint,p_format_version integer,p_payload jsonb)
  returns jsonb language sql volatile security invoker set search_path = ''
  as $$ select site_data.save_draft(p_site_id,p_expected_revision,p_format_version,p_payload) $$;
create function public.site_publish(p_site_id uuid,p_expected_revision bigint) returns jsonb
  language sql volatile security invoker set search_path = '' as $$ select site_data.publish(p_site_id,p_expected_revision) $$;
create function public.site_restore(p_site_id uuid,p_publication_id uuid,p_expected_revision bigint) returns jsonb
  language sql volatile security invoker set search_path = '' as $$ select site_data.restore(p_site_id,p_publication_id,p_expected_revision) $$;
create function public.site_withdraw(p_site_id uuid,p_expected_publication_id uuid) returns jsonb
  language sql volatile security invoker set search_path = '' as $$ select site_data.withdraw(p_site_id,p_expected_publication_id) $$;
create function public.site_history(p_site_id uuid,p_before_number bigint default null,p_limit integer default 20) returns jsonb
  language sql stable security invoker set search_path = '' as $$ select site_data.history(p_site_id,p_before_number,p_limit) $$;
create function public.site_current_publication(p_site_id uuid) returns jsonb
  language sql stable security invoker set search_path = '' as $$ select site_data.current_publication(p_site_id) $$;

revoke all on function public.site_create(),public.site_get(),public.site_save_draft(uuid,bigint,integer,jsonb),
  public.site_publish(uuid,bigint),public.site_restore(uuid,uuid,bigint),public.site_withdraw(uuid,uuid),
  public.site_history(uuid,bigint,integer),public.site_current_publication(uuid) from public,anon,authenticated,service_role;
grant execute on function public.site_create(),public.site_get(),public.site_save_draft(uuid,bigint,integer,jsonb),
  public.site_publish(uuid,bigint),public.site_restore(uuid,uuid,bigint),public.site_withdraw(uuid,uuid),
  public.site_history(uuid,bigint,integer) to authenticated;
grant execute on function public.site_current_publication(uuid) to anon,authenticated;
-- Capability owners are never table owners and never members of API roles.
-- Temporary CREATE is needed solely to transfer function ownership, then revoked.
-- PG17 role creators retain ADMIN but do not automatically receive SET.
grant ms_site_owner, ms_site_reader to current_user with set true;
grant create on schema site_data to ms_site_owner, ms_site_reader;
alter function site_data.create_site() owner to ms_site_owner;
alter function site_data.get_site() owner to ms_site_owner;
alter function site_data.save_draft(uuid,bigint,integer,jsonb) owner to ms_site_owner;
alter function site_data.publish(uuid,bigint) owner to ms_site_owner;
alter function site_data.restore(uuid,uuid,bigint) owner to ms_site_owner;
alter function site_data.withdraw(uuid,uuid) owner to ms_site_owner;
alter function site_data.history(uuid,bigint,integer) owner to ms_site_owner;
alter function site_data.current_publication(uuid) owner to ms_site_reader;
revoke create on schema site_data from ms_site_owner, ms_site_reader;
grant ms_site_owner, ms_site_reader to current_user with set false;
notify pgrst, 'reload schema';
