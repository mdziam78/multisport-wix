-- MS-07-01. Additive registries; existing documents/snapshots are not rewritten.
create role ms_publication_gate nologin nosuperuser nocreatedb nocreaterole noinherit nobypassrls;
create role ms_publication_operator nologin nosuperuser nocreatedb nocreaterole noinherit nobypassrls;
grant usage on schema site_data to ms_publication_gate,ms_publication_operator;

create function site_data.slug_valid(s text) returns boolean language sql immutable security invoker set search_path='' as $$
 select s is not null and length(s) between 3 and 40 and s ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and s ~ '[a-z]' and s not like 'xn--%'
 and s <> all(array['app','api','auth','logowanie','rejestracja','odzyskaj-haslo','ustaw-haslo','page-engine','power','balance','elite','design-system','p','p-pro','www','multisport','admin','support','pomoc','kontakt','kontakty','cennik','szablony','mail','email','smtp','ftp','cdn','assets','static','media','status','preview','staging','test','localhost','autodiscover','wpad','robots','sitemap','favicon','publish-media','images','page-engine-media'])
$$;
create table site_data.publication_addresses (
 site_id uuid primary key references site_data.sites(id) on delete restrict,
 owner_id uuid not null unique references auth.users(id) on delete restrict,
 slug text unique check(slug is null or site_data.slug_valid(slug)),
 epoch bigint not null default 0 check(epoch between 0 and 9007199254740991),
 variant text not null default 'free' check(variant in ('free','pro')),
 first_published_at timestamptz,
 license_version bigint not null default 0,
 last_request uuid, last_command jsonb
);
create table site_data.publication_entitlements (
 site_id uuid primary key references site_data.sites(id) on delete restrict,
 owner_id uuid not null unique references auth.users(id) on delete restrict,
 tier text not null default 'free' check(tier in ('free','pro')),
 version bigint not null default 0 check(version between 0 and 9007199254740991),
 expires_at timestamptz, source text not null default 'default',
 updated_at timestamptz not null default clock_timestamp(),
 check(tier='pro' or expires_at is null)
);
create table site_data.address_attempts (
 site_id uuid primary key references site_data.sites(id) on delete restrict,
 owner_id uuid not null references auth.users(id) on delete restrict,
 attempts timestamptz[] not null default '{}'
);
create function site_data.campaign_valid(c jsonb) returns boolean language sql immutable security invoker set search_path='' as $$
 select coalesce(jsonb_typeof(c)='object' and c-ARRAY['graphic','heading','description','cta','url'] = '{}'::jsonb
 and c ?& ARRAY['graphic','heading','description','cta','url']
 and (select bool_and(jsonb_typeof(value)='string') from jsonb_each(c))
 and c->>'graphic' in ('multisport-mark','demo-gym-v1')
 and not exists(select 1 from jsonb_each_text(c) f where key in ('heading','description','cta') and value !~ U&'[^\0009-\000d\0020\0085\00a0\1680\2000-\200a\2028\2029\202f\205f\3000\feff]')
 and length(c->>'heading')<=120 and length(c->>'description')<=500 and length(c->>'cta')<=60
 and ((c->>'heading')||(c->>'description')||(c->>'cta')) !~ '[<>[:cntrl:]]'
 and length(c->>'url') <= 2048
 and c->>'url' ~ '^https://(www\.)?(multisport|fitguru|venoos)\.pl(/[A-Za-z0-9._~!$&''()*+,;=:@/-]*)?$', false)
$$;
create table site_data.publication_campaigns (
 id uuid primary key default gen_random_uuid(), active boolean not null default false,
 config jsonb not null check(site_data.campaign_valid(config)),
 updated_at timestamptz not null default clock_timestamp()
);
create unique index publication_one_active_campaign on site_data.publication_campaigns(active) where active;
create table site_data.publication_audit (
 id bigint generated always as identity primary key,
 kind text not null, subject uuid not null, actor text not null, reason text not null,
 happened_at timestamptz not null default clock_timestamp(), before_value jsonb, after_value jsonb
);
do $$declare t text;begin
 foreach t in array array['publication_addresses','publication_entitlements','address_attempts','publication_campaigns','publication_audit'] loop
 execute format('alter table site_data.%I enable row level security',t);
 execute format('alter table site_data.%I force row level security',t);
 execute format('revoke all on site_data.%I from public,anon,authenticated,service_role',t);
 end loop;
end $$;

grant select,insert,update on site_data.publication_addresses,site_data.address_attempts to ms_site_owner;
grant select,insert on site_data.publication_entitlements to ms_site_owner;
create policy publication_address_owner on site_data.publication_addresses for all to ms_site_owner
 using(owner_id=(select site_data.owner_uid())) with check(owner_id=(select site_data.owner_uid()) and exists(select 1 from site_data.sites s where s.id=site_id));
create policy address_attempt_owner on site_data.address_attempts for all to ms_site_owner
 using(owner_id=(select site_data.owner_uid())) with check(owner_id=(select site_data.owner_uid()) and exists(select 1 from site_data.sites s where s.id=site_id));
create policy entitlement_owner_read on site_data.publication_entitlements for select to ms_site_owner using(owner_id=(select site_data.owner_uid()));
create policy entitlement_default on site_data.publication_entitlements for insert to ms_site_owner
 with check(owner_id=(select site_data.owner_uid()) and tier='free' and version=0 and expires_at is null and source='default' and exists(select 1 from site_data.sites s where s.id=site_id));
grant select on site_data.publication_addresses,site_data.publication_entitlements to ms_publication_gate;
create policy address_gate on site_data.publication_addresses for select to ms_publication_gate using(true);
create policy entitlement_gate on site_data.publication_entitlements for select to ms_publication_gate using(true);
grant select,insert,update on site_data.publication_entitlements,site_data.publication_campaigns to ms_publication_operator;
grant select,insert on site_data.publication_audit to ms_publication_operator;
grant usage on sequence site_data.publication_audit_id_seq to ms_publication_operator;
create policy entitlement_operator on site_data.publication_entitlements for all to ms_publication_operator using(true) with check(true);
create policy campaign_operator on site_data.publication_campaigns for all to ms_publication_operator using(true) with check(true);
create policy audit_operator on site_data.publication_audit for all to ms_publication_operator using(true) with check(true);
grant select(id,owner_id),update(id) on site_data.sites to ms_publication_operator;
create policy publication_operator_site_select on site_data.sites for select to ms_publication_operator using(true);
create policy publication_operator_site_lock on site_data.sites for update to ms_publication_operator using(true) with check(true);

create function site_data.address_guard() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if tg_op='DELETE' then raise exception using errcode='23514',message='publication_address_delete_forbidden';end if;
 if new.site_id<>old.site_id or new.owner_id<>old.owner_id or (old.first_published_at is not null and (new.slug is distinct from old.slug or new.first_published_at is distinct from old.first_published_at)) then
 raise exception using errcode='23514',message='publication_slug_immutable';end if;
 return new;
end $$;
create trigger publication_address_guard before update or delete on site_data.publication_addresses for each row execute function site_data.address_guard();
create function site_data.publication_audit_change() returns trigger language plpgsql security definer set search_path='' as $$
declare reason text:=current_setting('multisport.operator_reason',true);
begin
 -- Default FREE is system initialization, not an operator grant.
 if tg_table_name='publication_entitlements' and tg_op='INSERT' and to_jsonb(new)->>'version'='0' and to_jsonb(new)->>'tier'='free' and to_jsonb(new)->>'source'='default' then return new;end if;
 if reason is null or length(btrim(reason)) not between 3 and 500 then raise exception using errcode='22023',message='operator_reason_required';end if;
 insert into site_data.publication_audit(kind,subject,actor,reason,before_value,after_value)
 values(tg_table_name,case when tg_table_name='publication_entitlements' then (to_jsonb(new)->>'site_id')::uuid else (to_jsonb(new)->>'id')::uuid end,
 session_user,reason,case when tg_op='UPDATE' then to_jsonb(old) else null end,to_jsonb(new));
 return new;
end $$;
create trigger entitlement_audit after insert or update on site_data.publication_entitlements for each row execute function site_data.publication_audit_change();
create function site_data.initialize_publication_entitlement() returns trigger language plpgsql security invoker set search_path='' as $$
begin insert into site_data.publication_entitlements(site_id,owner_id) values(new.id,new.owner_id);return new;end $$;
create trigger site_default_entitlement after insert on site_data.sites for each row execute function site_data.initialize_publication_entitlement();
create trigger campaign_audit after insert or update on site_data.publication_campaigns for each row execute function site_data.publication_audit_change();
create trigger publication_audit_immutable before update or delete on site_data.publication_audit for each row execute function site_data.guard_publication();

-- No Auth or table ownership bypass. This capability can inspect only the two
-- small registries; it cannot read payloads, private drafts, media or Auth.
create function site_data.publication_allowed(p_site uuid) returns boolean language sql stable security definer set search_path='' as $$
 select not exists(select 1 from site_data.publication_addresses a where a.site_id=p_site and a.first_published_at is not null)
 or exists(select 1 from site_data.publication_addresses a left join site_data.publication_entitlements e on e.site_id=a.site_id
 where a.site_id=p_site and a.slug is not null and a.first_published_at is not null and (a.variant='free' or
 (e.tier='pro' and e.version=a.license_version and (e.expires_at is null or e.expires_at>statement_timestamp()))))
$$;
alter policy sites_public_pointer on site_data.sites using(active_publication_id is not null and site_data.publication_allowed(id));
grant select(site_id,slug,variant,first_published_at) on site_data.publication_addresses to ms_site_reader;
create policy publication_address_reader on site_data.publication_addresses for select to ms_site_reader
 using(first_published_at is not null and site_data.publication_allowed(site_id));
grant select(id,active,config) on site_data.publication_campaigns to ms_site_reader;
create policy campaign_active_reader on site_data.publication_campaigns for select to ms_site_reader using(active);

create function site_data.publication_status() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare s site_data.sites; a site_data.publication_addresses; e site_data.publication_entitlements; p jsonb;
begin
 perform site_data.require_owner();select * into s from site_data.sites;
 if not found then return null;end if;
 select * into a from site_data.publication_addresses where site_id=s.id;
 select * into e from site_data.publication_entitlements where site_id=s.id;
 select to_jsonb(v) into p from site_data.site_publications v where v.id=s.active_publication_id;
 return jsonb_build_object('epoch',coalesce(a.epoch,0),'slug',a.slug,'variant',coalesce(a.variant,'free'),'locked',a.first_published_at is not null,
 'licenseVersion',coalesce(e.version,0),'tier',case when e.tier='pro' and (e.expires_at is null or e.expires_at>statement_timestamp()) then 'pro' else 'free' end,
 'expiresAt',e.expires_at,'available',p is not null and site_data.publication_allowed(s.id),'publication',p);
end $$;

-- Preserve the existing snapshot engine, but remove every legacy entry point
-- that could mutate the pointer without the publication-state CAS.
alter function site_data.publish(uuid,bigint) rename to publish_snapshot;
alter function site_data.withdraw(uuid,uuid) rename to withdraw_snapshot;
revoke all on function site_data.publish_snapshot(uuid,bigint),site_data.withdraw_snapshot(uuid,uuid) from public,anon,authenticated,service_role;
create function site_data.publish(p_site_id uuid,p_expected_revision bigint) returns jsonb language plpgsql security definer set search_path='' as $$
begin perform site_data.require_owner();if not exists(select 1 from site_data.sites where id=p_site_id) then raise exception using errcode='P0002',message='site_not_found';end if;raise exception using errcode='22023',message='publication_state_required';end $$;
create function site_data.withdraw(p_site_id uuid,p_expected_publication_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
begin perform site_data.require_owner();if not exists(select 1 from site_data.sites where id=p_site_id) then raise exception using errcode='P0002',message='site_not_found';end if;raise exception using errcode='22023',message='publication_state_required';end $$;

create function site_data.commercial_document(p jsonb,v text) returns boolean language sql stable security invoker set search_path='' as $$
 select coalesce(site_data.page_valid(p,'published') and p->'appearance'->>'variant' in ('power','balance','elite')
 and p->'hero'->>'asset' ~ '^media:' and not exists(select 1 from jsonb_path_query(p,'$.**.asset') m where m #>> '{}' not like 'media:%')
 and (v='pro' or (jsonb_array_length(coalesce(p->'pricing','[]'::jsonb))=0 and jsonb_array_length(coalesce(p->'gallery','[]'::jsonb))=0)),false)
$$;
create function site_data.publication_command(p_op text,p_expected_state bigint,p_expected_revision bigint,p_expected_license bigint,p_request uuid,p_variant text default 'free',p_slug text default null,p_expected_publication uuid default null)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare s site_data.sites; a site_data.publication_addresses; e site_data.publication_entitlements; d site_data.site_drafts; command jsonb; result jsonb; recent timestamptz[];
begin
 perform site_data.require_owner();
 if p_request is null or p_op is null or p_op not in ('reserve','publish','withdraw','variant') or p_variant is null or p_variant not in ('free','pro') then raise exception using errcode='22023',message='publication_invalid';end if;
 select * into s from site_data.sites for update;
 if not found then raise exception using errcode='P0002',message='site_not_found';end if;
 insert into site_data.publication_entitlements(site_id,owner_id) values(s.id,s.owner_id) on conflict do nothing;
 insert into site_data.publication_addresses(site_id,owner_id) values(s.id,s.owner_id) on conflict do nothing;
 -- All entitlement writes take the same site lock first. The owner needs
 -- SELECT only, never UPDATE authority over its own premium entitlement.
 select * into e from site_data.publication_entitlements where site_id=s.id;
 select * into a from site_data.publication_addresses where site_id=s.id for update;
 command:=jsonb_build_array(p_op,p_expected_state,p_expected_revision,p_expected_license,p_variant,p_slug,p_expected_publication);
 if a.last_request=p_request then
 if a.last_command is distinct from command then raise exception using errcode='40001',message='publication_conflict';end if;
 return site_data.publication_status();end if;
 if p_expected_state is distinct from a.epoch or p_expected_license is distinct from e.version then raise exception using errcode='40001',message='publication_conflict';end if;
 if p_op='reserve' then
 insert into site_data.address_attempts(site_id,owner_id) values(s.id,s.owner_id) on conflict do nothing;
 select coalesce(array_agg(t),'{}') into recent from site_data.address_attempts r,unnest(r.attempts) t where r.site_id=s.id and t>clock_timestamp()-interval '1 minute';
 if cardinality(recent)>=10 then return jsonb_build_object('error','rate_limit');end if;
 update site_data.address_attempts set attempts=array_append(recent,clock_timestamp()) where site_id=s.id;
 -- Expected user rejections return a typed result so the attempt is committed.
 if not site_data.slug_valid(p_slug) then return jsonb_build_object('error','invalid_slug');end if;
 if a.first_published_at is not null and a.slug is distinct from p_slug then return jsonb_build_object('error','slug_locked');end if;
 begin update site_data.publication_addresses set slug=p_slug where site_id=s.id;
 exception when unique_violation then return jsonb_build_object('error','slug_taken');end;
 elsif p_op='withdraw' then
 if s.active_publication_id is distinct from p_expected_publication then raise exception using errcode='40001',message='publication_conflict';end if;
 if s.active_publication_id is not null then perform site_data.withdraw_snapshot(s.id,p_expected_publication);end if;
 else
 if a.slug is null then raise exception using errcode='22023',message='publication_address_required';end if;
 if p_variant='pro' and not(e.tier='pro' and (e.expires_at is null or e.expires_at>statement_timestamp())) then raise exception using errcode='22023',message='publication_pro_required';end if;
 if s.active_publication_id is distinct from p_expected_publication then raise exception using errcode='40001',message='publication_conflict';end if;
 if p_op='variant' then
 if s.active_publication_id is null or (not site_data.publication_allowed(s.id) and p_variant<>'pro') then raise exception using errcode='22023',message='publication_inactive';end if;
 select payload into result from site_data.site_publications where id=s.active_publication_id;
 else
 select * into d from site_data.site_drafts where site_id=s.id for update;
 if d.revision is distinct from p_expected_revision then raise exception using errcode='40001',message='site_revision_conflict';end if;
 result:=d.payload;
 end if;
 if not site_data.commercial_document(result,p_variant) then raise exception using errcode='22023',message='publication_document_or_plan_invalid';end if;
 update site_data.publication_addresses set variant=p_variant,license_version=e.version,first_published_at=coalesce(first_published_at,clock_timestamp()) where site_id=s.id;
 if p_op='publish' then perform site_data.publish_snapshot(s.id,p_expected_revision);end if;
 end if;
 update site_data.publication_addresses set epoch=epoch+1,last_request=p_request,last_command=command where site_id=s.id;
 return site_data.publication_status();
end $$;

create function site_data.publication_resolve(p_slug text) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('slug',a.slug,'variant',a.variant,'publication',site_data.current_publication(a.site_id))
 from site_data.publication_addresses a where a.slug=p_slug and a.first_published_at is not null
 and site_data.current_publication(a.site_id) is not null
$$;
create function site_data.publication_campaign(p_slug text) returns jsonb language sql stable security definer set search_path='' as $$
 select c.config from site_data.publication_campaigns c where c.active and exists(select 1 from site_data.publication_addresses a
 where a.slug=p_slug and a.variant='free' and a.first_published_at is not null and site_data.current_publication(a.site_id) is not null)
$$;

-- Private operator API: no facade in public and no runtime credentials.
create function site_data.operator_entitlement(p_owner uuid,p_tier text,p_until timestamptz,p_reason text,p_source text default 'owner_decision') returns void
language plpgsql volatile security definer set search_path='' as $$
declare s uuid;
begin
 if p_tier is null or p_tier not in ('free','pro') or p_reason is null or length(btrim(p_reason)) not between 3 and 500
 or p_source is null or p_source not in ('owner_decision','controlled_test','stripe') or (p_tier='free' and p_until is not null)
 or (p_until is not null and p_until<=clock_timestamp()) then raise exception using errcode='22023',message='entitlement_invalid';end if;
 select id into s from site_data.sites where owner_id=p_owner for update;
 if not found then raise exception using errcode='P0002',message='site_not_found';end if;
 perform set_config('multisport.operator_reason',p_reason,true);
 insert into site_data.publication_entitlements(site_id,owner_id,tier,version,expires_at,source) values(s,p_owner,p_tier,1,p_until,p_source)
 on conflict(site_id) do update set tier=excluded.tier,version=publication_entitlements.version+1,expires_at=excluded.expires_at,source=excluded.source,updated_at=clock_timestamp();
end $$;
create function site_data.operator_campaign(p_id uuid,p_active boolean,p_config jsonb,p_reason text) returns uuid
language plpgsql volatile security definer set search_path='' as $$
declare result uuid:=coalesce(p_id,gen_random_uuid());
begin
 if p_active is null or not site_data.campaign_valid(p_config) or p_reason is null or length(btrim(p_reason)) not between 3 and 500 then raise exception using errcode='22023',message='campaign_invalid';end if;
 perform pg_advisory_xact_lock(70701);perform set_config('multisport.operator_reason',p_reason,true);
 if p_active then update site_data.publication_campaigns set active=false,updated_at=clock_timestamp() where active and id<>result;end if;
 insert into site_data.publication_campaigns(id,active,config) values(result,p_active,p_config)
 on conflict(id) do update set active=excluded.active,config=excluded.config,updated_at=clock_timestamp();return result;
end $$;

-- Assign only function capabilities; none of these roles owns product tables.
grant ms_site_owner,ms_site_reader,ms_publication_gate,ms_publication_operator to current_user with set true;
grant create on schema site_data to ms_site_owner,ms_site_reader,ms_publication_gate,ms_publication_operator;
alter function site_data.publication_allowed(uuid) owner to ms_publication_gate;
alter function site_data.publication_status() owner to ms_site_owner;
alter function site_data.publish(uuid,bigint) owner to ms_site_owner;
alter function site_data.withdraw(uuid,uuid) owner to ms_site_owner;
alter function site_data.publication_command(text,bigint,bigint,bigint,uuid,text,text,uuid) owner to ms_site_owner;
alter function site_data.publication_resolve(text) owner to ms_site_reader;
alter function site_data.publication_campaign(text) owner to ms_site_reader;
alter function site_data.publication_audit_change() owner to ms_publication_operator;
alter function site_data.operator_entitlement(uuid,text,timestamptz,text,text) owner to ms_publication_operator;
alter function site_data.operator_campaign(uuid,boolean,jsonb,text) owner to ms_publication_operator;
revoke create on schema site_data from ms_site_owner,ms_site_reader,ms_publication_gate,ms_publication_operator;
grant ms_site_owner,ms_site_reader,ms_publication_gate,ms_publication_operator to current_user with set false;
revoke all on function site_data.slug_valid(text),site_data.campaign_valid(jsonb),site_data.address_guard(),site_data.publication_audit_change(),site_data.initialize_publication_entitlement(),
 site_data.publication_allowed(uuid),site_data.publication_status(),site_data.publication_command(text,bigint,bigint,bigint,uuid,text,text,uuid),
 site_data.commercial_document(jsonb,text),site_data.publication_resolve(text),site_data.publication_campaign(text),
 site_data.operator_entitlement(uuid,text,timestamptz,text,text),site_data.operator_campaign(uuid,boolean,jsonb,text),site_data.publish(uuid,bigint),site_data.withdraw(uuid,uuid)
 from public,anon,authenticated,service_role;
grant execute on function site_data.slug_valid(text),site_data.address_guard(),site_data.commercial_document(jsonb,text),site_data.publish_snapshot(uuid,bigint),site_data.withdraw_snapshot(uuid,uuid),site_data.initialize_publication_entitlement() to ms_site_owner;
grant execute on function site_data.campaign_valid(jsonb),site_data.publication_audit_change() to ms_publication_operator;
grant execute on function site_data.publication_allowed(uuid) to ms_site_owner,ms_site_reader;
grant execute on function site_data.publication_status(),site_data.publication_command(text,bigint,bigint,bigint,uuid,text,text,uuid),site_data.publish(uuid,bigint),site_data.withdraw(uuid,uuid) to authenticated;
grant execute on function site_data.publication_resolve(text),site_data.publication_campaign(text) to anon,authenticated;
grant execute on function site_data.operator_entitlement(uuid,text,timestamptz,text,text),site_data.operator_campaign(uuid,boolean,jsonb,text) to ms_publication_operator;
create function public.publication_status() returns jsonb language sql stable security invoker set search_path='' as $$select site_data.publication_status()$$;
create function public.publication_command(p_op text,p_expected_state bigint,p_expected_revision bigint,p_expected_license bigint,p_request uuid,p_variant text default 'free',p_slug text default null,p_expected_publication uuid default null)
returns jsonb language sql volatile security invoker set search_path='' as $$select site_data.publication_command(p_op,p_expected_state,p_expected_revision,p_expected_license,p_request,p_variant,p_slug,p_expected_publication)$$;
create function public.publication_resolve(p_slug text) returns jsonb language sql stable security invoker set search_path='' as $$select site_data.publication_resolve(p_slug)$$;
create function public.publication_campaign(p_slug text) returns jsonb language sql stable security invoker set search_path='' as $$select site_data.publication_campaign(p_slug)$$;
revoke all on function public.publication_status(),public.publication_command(text,bigint,bigint,bigint,uuid,text,text,uuid),public.publication_resolve(text),public.publication_campaign(text) from public,anon,authenticated,service_role;
grant execute on function public.publication_status(),public.publication_command(text,bigint,bigint,bigint,uuid,text,text,uuid) to authenticated;
grant execute on function public.publication_resolve(text),public.publication_campaign(text) to anon,authenticated;
notify pgrst,'reload schema';
