-- JSON Schema integers include representations such as 0.0. Validate first,
-- then cast the bounded mathematical integer without rejecting its spelling.
create or replace function site_data.page_valid(p_payload jsonb, p_mode text) returns boolean
language plpgsql immutable security invoker set search_path = '' as $$
declare v_price jsonb; v_used integer[] := '{}'; v_index integer;
begin
  if p_mode is null or p_mode not in ('draft','published') or p_payload is null
    or octet_length(p_payload::text) > 262144 then return false; end if;
  if not extensions.jsonb_matches_schema((site_data.page_schema()->p_mode)::json, p_payload) then return false; end if;
  for v_price in select value from jsonb_array_elements(coalesce(p_payload->'pricing','[]'::jsonb)) loop
    if v_price ? 'serviceIndex' then
      v_index := ((v_price->>'serviceIndex')::numeric)::integer;
      if v_index >= jsonb_array_length(coalesce(p_payload->'services','[]'::jsonb)) or v_index = any(v_used) then return false; end if;
      v_used := array_append(v_used,v_index);
    end if;
  end loop;
  return true;
end $$;
