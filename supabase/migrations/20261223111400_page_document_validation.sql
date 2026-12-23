create function site_data.page_schema() returns jsonb language sql immutable security invoker set search_path = '' as $schema$ select $json${"draft":{"$schema":"http://json-schema.org/draft-07/schema#","type":"object","additionalProperties":false,"properties":{"schemaVersion":{"const":1},"business":{"type":"object","additionalProperties":false,"properties":{"name":{"type":"string","minLength":1,"maxLength":100,"pattern":"[^\\u0009-\\u000d\\u0020\\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff]","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}},"summary":{"type":"string","minLength":1,"maxLength":500,"pattern":"[^\\u0009-\\u000d\\u0020\\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff]","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}}}},"about":{"type":"string","minLength":0,"maxLength":3000,"not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}},"services":{"type":"array","maxItems":6,"items":{"type":"object","additionalProperties":false,"properties":{"name":{"type":"string","minLength":1,"maxLength":100,"pattern":"[^\\u0009-\\u000d\\u0020\\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff]","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}},"description":{"type":"string","minLength":1,"maxLength":1000,"pattern":"[^\\u0009-\\u000d\\u0020\\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff]","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}}}}},"hero":{"type":"object","additionalProperties":false,"properties":{"asset":{"enum":["demo-gym-v1"]},"alt":{"type":"string","minLength":1,"maxLength":200,"pattern":"[^\\u0009-\\u000d\\u0020\\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff]","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}}}},"logo":{"type":"object","additionalProperties":false,"properties":{"asset":{"enum":["demo-gym-v1"]},"alt":{"type":"string","minLength":0,"maxLength":200,"not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}}}},"gallery":{"type":"array","maxItems":6,"items":{"type":"object","additionalProperties":false,"properties":{"asset":{"enum":["demo-gym-v1"]},"alt":{"type":"string","minLength":1,"maxLength":200,"pattern":"[^\\u0009-\\u000d\\u0020\\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff]","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}}}}},"contact":{"type":"object","additionalProperties":false,"properties":{"email":{"type":"string","minLength":1,"maxLength":254,"pattern":"^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}},"phone":{"type":"string","minLength":1,"maxLength":32,"pattern":"^\\+?[0-9][0-9 ()-]{4,30}[0-9]$","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}},"website":{"type":"string","minLength":1,"maxLength":2048,"pattern":"^https://[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+(?:/[A-Za-z0-9._~!$&'()*+,;=:@%/?#-]*)?$","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}},"area":{"type":"string","minLength":0,"maxLength":300,"not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}}}},"pricing":{"type":"array","maxItems":6,"items":{"type":"object","additionalProperties":false,"properties":{"serviceIndex":{"type":"integer","minimum":0,"maximum":5},"amount":{"type":"integer","minimum":0,"maximum":100000000},"currency":{"const":"PLN"},"unit":{"type":"string","minLength":0,"maxLength":50,"not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}}}}},"appearance":{"type":"object","additionalProperties":false,"properties":{"variant":{"const":"reference"},"color":{"enum":["energy"]}}}}},"published":{"$schema":"http://json-schema.org/draft-07/schema#","type":"object","additionalProperties":false,"properties":{"schemaVersion":{"const":1},"business":{"type":"object","additionalProperties":false,"properties":{"name":{"type":"string","minLength":1,"maxLength":100,"pattern":"[^\\u0009-\\u000d\\u0020\\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff]","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}},"summary":{"type":"string","minLength":1,"maxLength":500,"pattern":"[^\\u0009-\\u000d\\u0020\\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff]","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}}},"required":["name","summary"]},"about":{"type":"string","minLength":0,"maxLength":3000,"not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}},"services":{"type":"array","minItems":1,"maxItems":6,"items":{"type":"object","additionalProperties":false,"properties":{"name":{"type":"string","minLength":1,"maxLength":100,"pattern":"[^\\u0009-\\u000d\\u0020\\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff]","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}},"description":{"type":"string","minLength":1,"maxLength":1000,"pattern":"[^\\u0009-\\u000d\\u0020\\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff]","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}}},"required":["name","description"]}},"hero":{"type":"object","additionalProperties":false,"properties":{"asset":{"enum":["demo-gym-v1"]},"alt":{"type":"string","minLength":1,"maxLength":200,"pattern":"[^\\u0009-\\u000d\\u0020\\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff]","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}}},"required":["asset","alt"]},"logo":{"type":"object","additionalProperties":false,"properties":{"asset":{"enum":["demo-gym-v1"]},"alt":{"type":"string","minLength":0,"maxLength":200,"not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}}},"required":["asset","alt"]},"gallery":{"type":"array","maxItems":6,"items":{"type":"object","additionalProperties":false,"properties":{"asset":{"enum":["demo-gym-v1"]},"alt":{"type":"string","minLength":1,"maxLength":200,"pattern":"[^\\u0009-\\u000d\\u0020\\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff]","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}}},"required":["asset","alt"]}},"contact":{"type":"object","additionalProperties":false,"properties":{"email":{"type":"string","minLength":1,"maxLength":254,"pattern":"^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}},"phone":{"type":"string","minLength":1,"maxLength":32,"pattern":"^\\+?[0-9][0-9 ()-]{4,30}[0-9]$","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}},"website":{"type":"string","minLength":1,"maxLength":2048,"pattern":"^https://[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+(?:/[A-Za-z0-9._~!$&'()*+,;=:@%/?#-]*)?$","not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}},"area":{"type":"string","minLength":0,"maxLength":300,"not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}}},"required":[],"anyOf":[{"required":["email"]},{"required":["phone"]},{"required":["website"]}]},"pricing":{"type":"array","maxItems":6,"items":{"type":"object","additionalProperties":false,"properties":{"serviceIndex":{"type":"integer","minimum":0,"maximum":5},"amount":{"type":"integer","minimum":0,"maximum":100000000},"currency":{"const":"PLN"},"unit":{"type":"string","minLength":0,"maxLength":50,"not":{"pattern":"[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f]"}}},"required":["serviceIndex","amount","currency"]}},"appearance":{"type":"object","additionalProperties":false,"properties":{"variant":{"const":"reference"},"color":{"enum":["energy"]}},"required":["variant","color"]}},"required":["schemaVersion","business","services","hero","contact","appearance"]}}$json$::jsonb $schema$;
-- Canonical page_schema() definition is prepended from schema.mjs before commit.
create extension if not exists pg_jsonschema with schema extensions;

create function site_data.page_valid(p_payload jsonb, p_mode text) returns boolean
language plpgsql immutable security invoker set search_path = '' as $$
declare v_price jsonb; v_used integer[] := '{}'; v_index integer;
begin
  if p_mode is null or p_mode not in ('draft','published') or p_payload is null
    or octet_length(p_payload::text) > 262144 then return false; end if;
  if not extensions.jsonb_matches_schema((site_data.page_schema()->p_mode)::json, p_payload) then return false; end if;
  for v_price in select value from jsonb_array_elements(coalesce(p_payload->'pricing','[]'::jsonb)) loop
    if v_price ? 'serviceIndex' then
      v_index := (v_price->>'serviceIndex')::integer;
      if v_index >= jsonb_array_length(coalesce(p_payload->'services','[]'::jsonb)) or v_index = any(v_used) then return false; end if;
      v_used := array_append(v_used,v_index);
    end if;
  end loop;
  return true;
end $$;

-- Invoker guards run with existing non-owner RLS capability. No new DML grants.
create function site_data.guard_page_document() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare v_payload jsonb;
begin
  if tg_table_name = 'site_drafts' then
    if not site_data.page_valid(new.payload,'draft') then
      raise exception using errcode='22023', message='site_invalid_draft';
    end if;
  elsif tg_table_name = 'site_publications' then
    if not site_data.page_valid(new.payload,'published') then
      raise exception using errcode='22023', message='site_invalid_publication';
    end if;
  elsif new.active_publication_id is not null then
    select payload into v_payload from site_data.site_publications
      where site_id=new.id and id=new.active_publication_id;
    -- Let the existing composite FK reject a missing/cross-site reference.
    if not found then return new; end if;
    if not site_data.page_valid(v_payload,'published') then
      raise exception using errcode='22023', message='site_invalid_publication';
    end if;
  end if;
  return new;
end $$;
create trigger draft_business_validation before insert or update of payload on site_data.site_drafts
  for each row execute function site_data.guard_page_document();
create trigger publication_business_validation before insert on site_data.site_publications
  for each row execute function site_data.guard_page_document();
create trigger active_publication_business_validation before update of active_publication_id on site_data.sites
  for each row execute function site_data.guard_page_document();
revoke all on function site_data.page_schema(),site_data.page_valid(jsonb,text),site_data.guard_page_document() from public,anon,authenticated,service_role;
grant execute on function site_data.page_schema(),site_data.page_valid(jsonb,text),site_data.guard_page_document() to ms_site_owner;
grant usage on schema extensions to ms_site_owner;
grant execute on function extensions.jsonb_matches_schema(json,jsonb) to ms_site_owner;
grant ms_site_owner to current_user with set true;
create or replace function site_data.publish(p_site_id uuid, p_expected_revision bigint) returns jsonb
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
  if not site_data.page_valid(v_draft.payload,'published') then
    raise exception using errcode = '22023', message = 'site_invalid_publication';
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
grant ms_site_owner to current_user with set false;
notify pgrst, 'reload schema';
