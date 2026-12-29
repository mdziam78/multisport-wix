-- Supplemental role/claims tests, ONLY on the disposable CLI database.
-- Real confirmed identities and API isolation are tested before this file.
begin;
-- Local fixture capability for SET ROLE tests only, rolled back at the end.
grant ms_site_owner to current_user with set true;
create extension if not exists pgtap with schema extensions;
select extensions.plan(33);
select extensions.ok(site_data.page_valid(jsonb_set((select payload from site_data.site_publications
  where payload->>'schemaVersion'='1' limit 1),'{pricing}',
  '[{"serviceIndex":0.0,"amount":0,"currency":"PLN"}]'::jsonb),'published'),
  'JSON numeric integer spelling 0.0 has the same business meaning as 0');
select extensions.ok(not has_schema_privilege('ms_site_owner','auth','USAGE'),'capability cannot look up managed Auth schema');
select extensions.ok((select reloptions @> array['security_invoker=true','security_barrier=true']
  from pg_class where oid='site_data.current_owner_identity'::regclass),'identity view preserves invoker RLS and barrier');
select extensions.ok(has_function_privilege('ms_site_owner','auth.uid()','EXECUTE'),'official current identity helper remains callable by stored view');
select extensions.is((select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='site_data' and c.relkind='r' and c.relrowsecurity and c.relforcerowsecurity),11::bigint,'all product tables including media, publication and campaigns force RLS');
select extensions.is((select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='site_data' and c.relkind='r' and not(c.relrowsecurity and c.relforcerowsecurity)),0::bigint,'no unprotected product table');
select extensions.ok(not has_table_privilege('authenticated','site_data.media_objects','INSERT'),'client cannot insert ready media');
select extensions.ok(not has_table_privilege('authenticated','site_data.media_capability','SELECT'),'client cannot read server capability digest');
select extensions.ok(not has_function_privilege('anon','public.media_mutate(text,uuid,jsonb)','EXECUTE'),'anon cannot mutate media');
select extensions.ok(not has_function_privilege('anon','public.builder_save(bigint,jsonb)','EXECUTE'),'anon cannot create/save through builder');
select extensions.is((select count(*) from pg_roles where rolname in ('ms_site_owner','ms_site_reader')
  and not rolcanlogin and not rolsuper and not rolbypassrls),2::bigint,'non-login capability roles never bypass RLS');
select extensions.is((select count(*) from pg_roles where rolname in ('ms_publication_gate','ms_publication_operator') and not rolcanlogin and not rolsuper and not rolbypassrls),2::bigint,'new publication roles never bypass RLS');
select extensions.ok(not pg_has_role('authenticated','ms_site_owner','MEMBER'),'API role cannot assume writer');
select extensions.ok(not pg_has_role('anon','ms_site_reader','MEMBER'),'anon cannot assume reader');
select extensions.ok(not has_table_privilege('authenticated','site_data.sites','SELECT'),'no raw owner table read');
select extensions.ok(not has_table_privilege('anon','site_data.site_drafts','SELECT'),'no anonymous draft read');
select extensions.ok(not has_table_privilege('ms_site_owner','site_data.site_publications','UPDATE'),'writer cannot update snapshots');
select extensions.ok(not has_table_privilege('ms_site_owner','site_data.site_publications','DELETE'),'writer cannot delete snapshots');
select extensions.ok(not has_column_privilege('ms_site_reader','site_data.sites','owner_id','SELECT'),'reader cannot read owner IDs');
select extensions.ok(not has_column_privilege('ms_site_reader','site_data.site_publications','source_draft_revision','SELECT'),'reader cannot read draft revisions');
select extensions.ok(not has_schema_privilege('ms_site_owner','site_data','CREATE'),'writer cannot replace helpers');
select extensions.is((select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  join pg_class t on t.relname='sites' and t.relnamespace=n.oid
  where n.nspname='site_data' and p.prosecdef and p.proowner=t.relowner),0::bigint,'definers are not table owners');
select extensions.ok(not has_function_privilege('anon','public.site_create()','EXECUTE'),'anon cannot create');
select extensions.ok(not has_function_privilege('authenticated','site_data.owner_uid()','EXECUTE'),'identity helper not granted to client');
select extensions.ok(has_function_privilege('anon','public.site_current_publication(uuid)','EXECUTE'),'public projection is callable');
select extensions.is((select count(*) from pg_publication_tables where schemaname='site_data'),0::bigint,'product data not in Realtime');
select set_config('sites_test.a',(select id::text from site_data.sites order by created_at limit 1),true);
select set_config('sites_test.b',(select id::text from site_data.sites order by created_at offset 1 limit 1),true);
select set_config('sites_test.publication',(select id::text from site_data.site_publications
  where site_id=current_setting('sites_test.a')::uuid order by publication_number limit 1),true);
select extensions.throws_ok(format('update site_data.site_publications set payload=''{}''::jsonb where id=%L::uuid',
  current_setting('sites_test.publication')),'42501','site_publication_immutable','snapshot trigger also rejects privileged writes');
select extensions.throws_ok(format('update site_data.sites set active_publication_id=%L::uuid where id=%L::uuid',
  current_setting('sites_test.publication'),current_setting('sites_test.b')),'23503',null,'composite FK rejects cross-site pointer');
select extensions.throws_ok(format('update site_data.sites set owner_id=(select owner_id from site_data.sites where id=%L::uuid) where id=%L::uuid',
  current_setting('sites_test.b'),current_setting('sites_test.a')),'42501','site_identity_immutable','ownership is immutable');
select set_config('request.jwt.claims',(select json_build_object('sub',owner_id,'role','authenticated','is_anonymous',false)::text
  from site_data.sites where id=current_setting('sites_test.a')::uuid),true);
set local role ms_site_owner;
-- Capture counts without granting the product role access to pgTAP's schema.
select set_config('sites_test.visible_sites',(select count(*)::text from site_data.sites),true);
select set_config('sites_test.visible_drafts',(select count(*)::text from site_data.site_drafts),true);
reset role;
select extensions.is(current_setting('sites_test.visible_sites')::bigint,1::bigint,'RLS without application filters exposes only A');
select extensions.is(current_setting('sites_test.visible_drafts')::bigint,1::bigint,'draft RLS without filters exposes only A');
-- Inject a failing trigger inside this rolled-back test transaction only.
create function pg_temp.sites_fail_pointer() returns trigger language plpgsql as $$
begin raise exception 'sites_test_rollback'; end $$;
create trigger sites_test_failure before update of active_publication_id on site_data.sites
  for each row execute function pg_temp.sites_fail_pointer();
select set_config('sites_test.count',(select count(*)::text from site_data.site_publications),true);
set local role authenticated;
select public.site_save_draft(current_setting('sites_test.a')::uuid,
  (public.site_get()->'draft'->>'revision')::bigint,1,(public.site_get()->'draft'->'payload'));
do $$ begin
  perform public.publication_command('publish',(public.publication_status()->>'epoch')::bigint,(public.site_get()->'draft'->>'revision')::bigint,(public.publication_status()->>'licenseVersion')::bigint,gen_random_uuid(),'free',null,(public.site_get()->'site'->>'active_publication_id')::uuid);
  perform set_config('sites_test.error','none',true);
exception when others then
  perform set_config('sites_test.error',sqlstate || ':' || sqlerrm,true);
end $$;
reset role;
select extensions.is(current_setting('sites_test.error'),'P0001:sites_test_rollback','failure rolls back entire publication transaction');
select extensions.is((select count(*) from site_data.site_publications),current_setting('sites_test.count')::bigint,'failed publication leaves no orphan snapshot');
select * from extensions.finish();
rollback;
