-- MS-05-01: private owner media and atomic first draft. No existing data rewritten.
create table site_data.media_capability (
  singleton boolean primary key default true check(singleton),
  token_hash text not null check(length(token_hash)=64)
);
alter table site_data.media_capability enable row level security;
alter table site_data.media_capability force row level security;
revoke all on site_data.media_capability from public,anon,authenticated,service_role;
grant select on site_data.media_capability to ms_site_owner;
create policy media_capability_server on site_data.media_capability for select to ms_site_owner using(true);
-- Provision a random server-only bearer capability's SHA-256 separately. No token in Git.
create table site_data.media_objects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete restrict,
  object_key text not null unique default gen_random_uuid()::text,
  state text not null default 'pending' check(state in ('pending','ready','deleting')),
  mime text check(mime in ('image/jpeg','image/png','image/webp')),
  width integer check(width>0), height integer check(height>0),
  bytes integer not null default 5242880 check(bytes between 1 and 5242880),
  created_at timestamptz not null default clock_timestamp(),
  check(state<>'ready' or (mime is not null and width is not null and height is not null and width::bigint*height<=20000000))
);
create index media_owner on site_data.media_objects(owner_id);
create table site_data.media_attempts (
  owner_id uuid primary key references auth.users(id) on delete restrict,
  attempts timestamptz[] not null default '{}'
);
alter table site_data.media_objects enable row level security;
alter table site_data.media_objects force row level security;
alter table site_data.media_attempts enable row level security;
alter table site_data.media_attempts force row level security;
revoke all on site_data.media_objects,site_data.media_attempts from public,anon,authenticated,service_role;
grant select,insert,update,delete on site_data.media_objects,site_data.media_attempts to ms_site_owner;
create policy media_owner_all on site_data.media_objects for all to ms_site_owner
  using(owner_id=(select site_data.owner_uid())) with check(owner_id=(select site_data.owner_uid()));
create policy media_attempts_owner on site_data.media_attempts for all to ms_site_owner
  using(owner_id=(select site_data.owner_uid())) with check(owner_id=(select site_data.owner_uid()));

create function site_data.media_ids(p jsonb) returns setof text language sql immutable security invoker set search_path='' as $$
  select distinct v #>> '{}' from jsonb_path_query(p,'$.**.asset') v where v #>> '{}' like 'media:%'
$$;
create function site_data.guard_media_refs() returns trigger language plpgsql security invoker set search_path='' as $$
declare asset text; uid uuid:=site_data.require_owner();
begin
  perform pg_advisory_xact_lock(hashtextextended(uid::text,501));
  for asset in select site_data.media_ids(new.payload) loop
    if not exists(select 1 from site_data.media_objects where id=substring(asset from 7)::uuid and owner_id=uid and state='ready') then
      raise exception using errcode='22023',message='media_invalid_reference';
    end if;
  end loop;
  return new;
end $$;
create trigger draft_media_refs before insert or update of payload on site_data.site_drafts for each row execute function site_data.guard_media_refs();
create trigger publication_media_refs before insert on site_data.site_publications for each row execute function site_data.guard_media_refs();

create function site_data.media_list() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  perform site_data.require_owner();
  return coalesce((select jsonb_agg(to_jsonb(m) order by created_at desc) from site_data.media_objects m),'[]'::jsonb);
end $$;
create function site_data.media_mutate(p_op text,p_id uuid default null,p_meta jsonb default '{}'::jsonb) returns jsonb
language plpgsql volatile security definer set search_path='' as $$
declare uid uuid:=site_data.require_owner(); m site_data.media_objects; recent timestamptz[]; supplied text;
begin
  supplied:=coalesce(current_setting('request.headers',true),'{}')::jsonb->>'x-media-capability';
  if supplied is null or length(supplied)<43 or not exists(select 1 from site_data.media_capability where token_hash=encode(sha256(convert_to(supplied,'UTF8')),'hex')) then
    raise exception using errcode='42501',message='media_server_only';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(uid::text,501));
  if p_op='reserve' then
    insert into site_data.media_attempts(owner_id) values(uid) on conflict do nothing;
    select coalesce(array_agg(t),'{}') into recent from site_data.media_attempts a,unnest(a.attempts) t where a.owner_id=uid and t>clock_timestamp()-interval '1 minute';
    if cardinality(recent)>=10 then raise exception using errcode='P0001',message='media_rate_limit'; end if;
    update site_data.media_attempts set attempts=array_append(recent,clock_timestamp()) where owner_id=uid;
    -- The reservation counts until physically removed; 20 x 5 MiB also bounds storage at 100 MiB.
    if (select count(*) from site_data.media_objects where owner_id=uid)>=20 then raise exception using errcode='P0001',message='media_storage_limit'; end if;
    insert into site_data.media_objects(owner_id) values(uid) returning * into m;
    return to_jsonb(m);
  end if;
  select * into m from site_data.media_objects where id=p_id for update;
  if not found then raise exception using errcode='P0002',message='media_not_found'; end if;
  if p_op='finish' and m.state='pending' then
    if p_meta is null or jsonb_typeof(p_meta)<>'object' or p_meta-ARRAY['mime','width','height','bytes']<>'{}'::jsonb or
      not (p_meta ?& ARRAY['mime','width','height','bytes']) then raise exception using errcode='22023',message='media_invalid'; end if;
    update site_data.media_objects set mime=p_meta->>'mime',width=(p_meta->>'width')::integer,height=(p_meta->>'height')::integer,
      bytes=(p_meta->>'bytes')::integer,state='ready' where id=p_id returning * into m;
    return to_jsonb(m);
  elsif p_op in ('delete','forget') then
    if exists(select 1 from site_data.site_drafts d where ('media:'||p_id::text) in (select site_data.media_ids(d.payload))) or
       exists(select 1 from site_data.site_publications p where ('media:'||p_id::text) in (select site_data.media_ids(p.payload))) then
      raise exception using errcode='23514',message='media_in_use';
    end if;
    if p_op='delete' then update site_data.media_objects set state='deleting' where id=p_id returning * into m;
    elsif m.state='deleting' then delete from site_data.media_objects where id=p_id;
    else raise exception using errcode='22023',message='media_not_deleting'; end if;
    return to_jsonb(m);
  end if;
  raise exception using errcode='22023',message='media_invalid_state';
end $$;

-- Atomic create + save. expectedRevision=0 never overwrites an existing draft.
create function site_data.builder_save(p_expected_revision bigint,p_payload jsonb) returns jsonb
language plpgsql volatile security definer set search_path='' as $$
declare s site_data.sites; d jsonb; uid uuid:=site_data.require_owner();
begin
  perform pg_advisory_xact_lock(hashtextextended(uid::text,502));
  select * into s from site_data.sites where owner_id=uid for update;
  if not found then
    if p_expected_revision is distinct from 0 then raise exception using errcode='40001',message='site_revision_conflict'; end if;
    s:=jsonb_populate_record(null::site_data.sites,site_data.create_site());
    d:=site_data.save_draft(s.id,1,1,p_payload);
  else
    if p_expected_revision is null or p_expected_revision<1 then raise exception using errcode='40001',message='site_revision_conflict'; end if;
    d:=site_data.save_draft(s.id,p_expected_revision,1,p_payload);
  end if;
  return jsonb_build_object('site',to_jsonb(s),'draft',d);
end $$;

-- Public media lookup follows exactly the active snapshot, never draft/history.
grant select on site_data.media_objects to ms_site_reader;
create policy media_current_only on site_data.media_objects for select to ms_site_reader using (
  state='ready' and exists(select 1 from site_data.site_publications p where ('media:'||media_objects.id::text) in (select site_data.media_ids(p.payload)))
);
create function site_data.media_current(p_site_id uuid,p_id uuid) returns jsonb language sql stable security definer set search_path='' as $$
  select to_jsonb(m) - 'owner_id' - 'created_at' from site_data.media_objects m
  where m.id=p_id and m.state='ready' and exists(select 1 from site_data.site_publications p where p.site_id=p_site_id and ('media:'||m.id::text) in (select site_data.media_ids(p.payload)))
$$;
revoke all on function site_data.media_ids(jsonb),site_data.guard_media_refs(),site_data.media_list(),site_data.media_mutate(text,uuid,jsonb),site_data.builder_save(bigint,jsonb),site_data.media_current(uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function site_data.media_ids(jsonb) to ms_site_owner,ms_site_reader;
grant execute on function site_data.guard_media_refs() to ms_site_owner;
grant execute on function site_data.media_list(),site_data.media_mutate(text,uuid,jsonb),site_data.builder_save(bigint,jsonb) to authenticated;
grant execute on function site_data.media_current(uuid,uuid) to anon,authenticated;
grant ms_site_owner,ms_site_reader to current_user with set true;
grant create on schema site_data to ms_site_owner,ms_site_reader;
alter function site_data.media_list() owner to ms_site_owner;
alter function site_data.media_mutate(text,uuid,jsonb) owner to ms_site_owner;
alter function site_data.builder_save(bigint,jsonb) owner to ms_site_owner;
alter function site_data.media_current(uuid,uuid) owner to ms_site_reader;
revoke create on schema site_data from ms_site_owner,ms_site_reader;
grant ms_site_owner,ms_site_reader to current_user with set false;
create function public.media_list() returns jsonb language sql stable security invoker set search_path='' as $$ select site_data.media_list() $$;
create function public.media_mutate(p_op text,p_id uuid default null,p_meta jsonb default '{}'::jsonb) returns jsonb language sql volatile security invoker set search_path='' as $$ select site_data.media_mutate(p_op,p_id,p_meta) $$;
create function public.builder_save(p_expected_revision bigint,p_payload jsonb) returns jsonb language sql volatile security invoker set search_path='' as $$ select site_data.builder_save(p_expected_revision,p_payload) $$;
create function public.media_current(p_site_id uuid,p_id uuid) returns jsonb language sql stable security invoker set search_path='' as $$ select site_data.media_current(p_site_id,p_id) $$;
revoke all on function public.media_list(),public.media_mutate(text,uuid,jsonb),public.builder_save(bigint,jsonb),public.media_current(uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.media_list(),public.media_mutate(text,uuid,jsonb),public.builder_save(bigint,jsonb) to authenticated;
grant execute on function public.media_current(uuid,uuid) to anon,authenticated;
notify pgrst,'reload schema';
create or replace function site_data.page_schema() returns jsonb language sql immutable security invoker set search_path = '' as $schema$ select $json${"draft":{"$schema":"http://json-schema.org/draft-07/schema#","type":"object","additionalProperties":false,"properties":{"schemaVersion":{"const":1},"business":{"type":"object","additionalProperties":false,"properties":{"name":{"type":"string","minLength":1,"maxLength":100,"pattern":"[^\\u0009-\\u000d\\u0020\\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff]","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}},"summary":{"type":"string","minLength":1,"maxLength":500,"pattern":"[^\\u0009-\\u000d\\u0020\\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff]","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}}}},"about":{"type":"string","minLength":0,"maxLength":3000,"not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}},"services":{"type":"array","maxItems":6,"items":{"type":"object","additionalProperties":false,"properties":{"name":{"type":"string","minLength":1,"maxLength":100,"pattern":"[^\\u0009-\\u000d\\u0020\\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff]","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}},"description":{"type":"string","minLength":1,"maxLength":1000,"pattern":"[^\\u0009-\\u000d\\u0020\\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff]","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}}}}},"hero":{"type":"object","additionalProperties":false,"properties":{"asset":{"type":"string","pattern":"^(demo-gym-v1|media:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$"},"alt":{"type":"string","minLength":1,"maxLength":200,"pattern":"[^\\u0009-\\u000d\\u0020\\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff]","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}}}},"logo":{"type":"object","additionalProperties":false,"properties":{"asset":{"type":"string","pattern":"^(demo-gym-v1|media:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$"},"alt":{"type":"string","minLength":0,"maxLength":200,"not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}}}},"gallery":{"type":"array","maxItems":6,"items":{"type":"object","additionalProperties":false,"properties":{"asset":{"type":"string","pattern":"^(demo-gym-v1|media:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$"},"alt":{"type":"string","minLength":1,"maxLength":200,"pattern":"[^\\u0009-\\u000d\\u0020\\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff]","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}}}}},"contact":{"type":"object","additionalProperties":false,"properties":{"email":{"type":"string","minLength":1,"maxLength":254,"pattern":"^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}},"phone":{"type":"string","minLength":1,"maxLength":32,"pattern":"^\\+?[0-9][0-9 ()-]{4,30}[0-9]$","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}},"website":{"type":"string","minLength":1,"maxLength":2048,"pattern":"^https://[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+(?:/[A-Za-z0-9._~!$&'()*+,;=:@%/?#-]*)?$","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}},"area":{"type":"string","minLength":0,"maxLength":300,"not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}}}},"pricing":{"type":"array","maxItems":6,"items":{"type":"object","additionalProperties":false,"properties":{"serviceIndex":{"type":"integer","minimum":0,"maximum":5},"amount":{"type":"integer","minimum":0,"maximum":100000000},"currency":{"const":"PLN"},"unit":{"type":"string","minLength":0,"maxLength":50,"not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}}}}},"appearance":{"anyOf":[{"type":"object","additionalProperties":false,"properties":{"variant":{"const":"reference"},"color":{"const":"energy"}}},{"type":"object","additionalProperties":false,"properties":{"variant":{"const":"power"},"color":{"enum":["lime","blue","violet","coral","graphite"]}}},{"type":"object","additionalProperties":false,"properties":{"variant":{"const":"balance"},"color":{"enum":["sage","teal","lavender","terracotta","navy"]}}},{"type":"object","additionalProperties":false,"properties":{"variant":{"const":"elite"},"color":{"enum":["gold","sky","burgundy","emerald","ivory"]}}}]}}},"published":{"$schema":"http://json-schema.org/draft-07/schema#","type":"object","additionalProperties":false,"properties":{"schemaVersion":{"const":1},"business":{"type":"object","additionalProperties":false,"properties":{"name":{"type":"string","minLength":1,"maxLength":100,"pattern":"[^\\u0009-\\u000d\\u0020\\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff]","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}},"summary":{"type":"string","minLength":1,"maxLength":500,"pattern":"[^\\u0009-\\u000d\\u0020\\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff]","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}}},"required":["name","summary"]},"about":{"type":"string","minLength":0,"maxLength":3000,"not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}},"services":{"type":"array","minItems":1,"maxItems":6,"items":{"type":"object","additionalProperties":false,"properties":{"name":{"type":"string","minLength":1,"maxLength":100,"pattern":"[^\\u0009-\\u000d\\u0020\\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff]","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}},"description":{"type":"string","minLength":1,"maxLength":1000,"pattern":"[^\\u0009-\\u000d\\u0020\\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff]","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}}},"required":["name","description"]}},"hero":{"type":"object","additionalProperties":false,"properties":{"asset":{"type":"string","pattern":"^(demo-gym-v1|media:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$"},"alt":{"type":"string","minLength":1,"maxLength":200,"pattern":"[^\\u0009-\\u000d\\u0020\\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff]","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}}},"required":["asset","alt"]},"logo":{"type":"object","additionalProperties":false,"properties":{"asset":{"type":"string","pattern":"^(demo-gym-v1|media:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$"},"alt":{"type":"string","minLength":0,"maxLength":200,"not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}}},"required":["asset","alt"]},"gallery":{"type":"array","maxItems":6,"items":{"type":"object","additionalProperties":false,"properties":{"asset":{"type":"string","pattern":"^(demo-gym-v1|media:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$"},"alt":{"type":"string","minLength":1,"maxLength":200,"pattern":"[^\\u0009-\\u000d\\u0020\\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff]","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}}},"required":["asset","alt"]}},"contact":{"type":"object","additionalProperties":false,"properties":{"email":{"type":"string","minLength":1,"maxLength":254,"pattern":"^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}},"phone":{"type":"string","minLength":1,"maxLength":32,"pattern":"^\\+?[0-9][0-9 ()-]{4,30}[0-9]$","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}},"website":{"type":"string","minLength":1,"maxLength":2048,"pattern":"^https://[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+(?:/[A-Za-z0-9._~!$&'()*+,;=:@%/?#-]*)?$","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}},"area":{"type":"string","minLength":0,"maxLength":300,"not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}}},"required":[],"anyOf":[{"required":["email"]},{"required":["phone"]},{"required":["website"]}]},"pricing":{"type":"array","maxItems":6,"items":{"type":"object","additionalProperties":false,"properties":{"serviceIndex":{"type":"integer","minimum":0,"maximum":5},"amount":{"type":"integer","minimum":0,"maximum":100000000},"currency":{"const":"PLN"},"unit":{"type":"string","minLength":0,"maxLength":50,"not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}}},"required":["serviceIndex","amount","currency"]}},"appearance":{"anyOf":[{"type":"object","additionalProperties":false,"properties":{"variant":{"const":"reference"},"color":{"const":"energy"}},"required":["variant","color"]},{"type":"object","additionalProperties":false,"properties":{"variant":{"const":"power"},"color":{"enum":["lime","blue","violet","coral","graphite"]}},"required":["variant","color"]},{"type":"object","additionalProperties":false,"properties":{"variant":{"const":"balance"},"color":{"enum":["sage","teal","lavender","terracotta","navy"]}},"required":["variant","color"]},{"type":"object","additionalProperties":false,"properties":{"variant":{"const":"elite"},"color":{"enum":["gold","sky","burgundy","emerald","ivory"]}},"required":["variant","color"]}]}},"required":["schemaVersion","business","services","hero","contact","appearance"]}}$json$::jsonb $schema$;

