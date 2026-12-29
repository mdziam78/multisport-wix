import assert from "node:assert/strict";
import { minimalExample } from "../src/page-engine/examples.ts";
import {cycleRpc,prepareAddress} from './publish-support.mjs';

/** Real API suite shared by isolated CI and explicitly controlled PREVIEW. */
export async function runSiteSuite(a, b, anon, {heroAsset}={}) {
  const checks = [];
  const pass = (name) => { checks.push(name); console.log(`PASS ${name}`); };
  async function rpc(client, name, args) {
    const result = await cycleRpc(client,name, args);
    const safeDetail=result.error?.message?.match(/^(?:permission denied for (?:schema|table|function) [a-z_]+|site_[a-z_]+)$/i)?.[0]??"details withheld";
    assert.equal(result.error?.code ?? null, null, `RPC ${name} failed (${result.error?.code ?? "unknown"}): ${safeDetail}`);
    return result.data;
  }
  async function denied(client, name, args, code) {
    const result = await cycleRpc(client,name, args);
    assert.ok(result.error, `RPC ${name} unexpectedly allowed`);
    if (code) assert.equal(result.error.code, code);
  }
  const aUser = await a.auth.getUser(); const bUser = await b.auth.getUser();
  assert.ok(aUser.data.user?.email_confirmed_at && bUser.data.user?.email_confirmed_at);
  assert.notEqual(aUser.data.user.id, bUser.data.user.id);
  assert.equal(aUser.data.user.is_anonymous, false); assert.equal(bUser.data.user.is_anonymous, false);
  pass("two distinct service-confirmed identities");
  const before = await rpc(a,"site_get");
  if(before && Object.keys(before.draft.payload).length && before.draft.payload._test!=="MS-03-02" && !/^(?:MS-03-03 test |MS-07-01 syntetyczna pracownia )/.test(before.draft.payload.business?.name??''))
    throw new Error("Refusing to overwrite a non-test draft. Use a controlled synthetic test account.");
  if(before?.draft.payload._test==='MS-03-02') {
    await denied(a,'site_publish',{p_site_id:before.site.id,p_expected_revision:before.draft.revision},'22023');
    const history=await rpc(a,'site_history',{p_site_id:before.site.id});
    const legacy=history.find(p=>p.payload._test==='MS-03-02');
    if(legacy) await denied(a,'site_restore',{p_site_id:before.site.id,p_publication_id:legacy.id,p_expected_revision:before.draft.revision},'22023');
    assert.deepEqual(await rpc(a,'site_get'),before);
    pass('legacy publication/restore rejected without rewriting existing draft or history');
  }
  const creations = await Promise.all(Array.from({ length: 4 }, () => rpc(a,"site_create")));
  const site = creations[0]; assert.ok(creations.every((s) => s.id === site.id));
  const other = await rpc(b,"site_create"); assert.notEqual(site.id,other.id);
  const current = await rpc(a,"site_get"); assert.equal(current.site.owner_id,aUser.data.user.id);
  if (before) assert.equal(before.site.id,site.id);
  pass("concurrent creation is unique, read preserves identity");
  await denied(anon,"site_create"); await denied(anon,"site_get");
  for (const [name,args] of [
    ["site_save_draft",{p_site_id:site.id,p_expected_revision:current.draft.revision,p_format_version:1,p_payload:{test:"cross-owner"}}],
    ["site_publish",{p_site_id:site.id,p_expected_revision:current.draft.revision}],
    ["site_withdraw",{p_site_id:site.id,p_expected_publication_id:crypto.randomUUID()}],
    ["site_history",{p_site_id:site.id}],
    ["site_restore",{p_site_id:site.id,p_publication_id:crypto.randomUUID(),p_expected_revision:current.draft.revision}],
  ]) await denied(b,name,args,"P0002");
  await denied(a,"site_save_draft",{p_site_id:other.id,p_expected_revision:1,p_format_version:1,p_payload:{test:"cross-owner"}},"P0002");
  assert.deepEqual((await rpc(a,"site_get")).draft,current.draft);
  pass("bidirectional owner isolation, anonymous writes denied, no state changes");
  for (const client of [a,b,anon]) {
    for (const table of ["sites","site_drafts","site_publications"]) {
      for (const query of [
        client.from(table).select("*"),client.from(table).insert({}),client.from(table).update({owner_id:aUser.data.user.id}).eq("id",site.id),
        client.from(table).delete().eq("id",site.id),client.from(table).upsert({id:site.id}),
        client.schema("site_data").from(table).select("*"),
      ]) assert.ok((await query).error,"Raw storage access unexpectedly allowed");
    }
    assert.ok((await client.rpc("create_site")).error,"Private helper unexpectedly exposed");
  }
  pass("raw REST, private schema, unfiltered reads and direct DML denied for all clients");
  let revision = current.draft.revision;
  // Never publish real customer content. This suite is for explicitly controlled
  // synthetic accounts and leaves only its own marked documents in their sites.
  assert.ok(heroAsset?.startsWith('media:'),'Real owned-media fixture required by MS-07-01');
  const fixture = structuredClone(minimalExample); fixture.business.name = "MS-03-03 test " + crypto.randomUUID();fixture.hero.asset=heroAsset;fixture.appearance={variant:'power',color:'lime'};
  const save = async (payload, rev=revision, version=1) => rpc(a,"site_save_draft",{p_site_id:site.id,p_expected_revision:rev,p_format_version:version,p_payload:payload});
  const empty = await save({}); revision = empty.revision;
  await denied(a,"site_publish",{p_site_id:site.id,p_expected_revision:revision},"22023");
  const pubBefore = await rpc(anon,"site_current_publication",{p_site_id:site.id});
  if (current.site.active_publication_id === null) assert.equal(pubBefore,null);
  for (const payload of [null,[],"scalar",{large:"x".repeat(262145)}])
    await denied(a,"site_save_draft",{p_site_id:site.id,p_expected_revision:revision,p_format_version:1,p_payload:payload},"22023");
  await denied(a,"site_save_draft",{p_site_id:site.id,p_expected_revision:revision,p_format_version:2,p_payload:fixture},"22023");
  assert.equal((await rpc(a,"site_get")).draft.revision,revision);
  pass("invalid versions, payload types, size and empty publication rejected atomically");
  const d1 = await save(fixture); revision=d1.revision;
  await prepareAddress(a);
  const publications = await Promise.all(Array.from({length:3},()=>rpc(a,"site_publish",{p_site_id:site.id,p_expected_revision:revision})));
  const p1=publications[0]; assert.ok(publications.every((p)=>p.id===p1.id)); assert.deepEqual(p1.payload,fixture);
  const public1 = await rpc(anon,"site_current_publication",{p_site_id:site.id});
  assert.deepEqual(Object.keys(public1).sort(),["site_id","id","publication_number","format_version","payload","published_at"].sort());
  assert.deepEqual(public1,await rpc(b,"site_current_publication",{p_site_id:site.id}));
  assert.deepEqual(public1.payload,fixture);
  pass("concurrent publication is idempotent and public projection contains only allowed fields");
  const d2=await save({...fixture,business:{...fixture.business,name:"MS-03-03 test B"}}); revision=d2.revision;
  assert.deepEqual(await rpc(anon,"site_current_publication",{p_site_id:site.id}),public1);
  await denied(a,"site_publish",{p_site_id:site.id,p_expected_revision:d1.revision},"40001");
  const p2=await rpc(a,"site_publish",{p_site_id:site.id,p_expected_revision:revision});
  assert.notEqual(p2.id,p1.id);
  await denied(a,"site_withdraw",{p_site_id:site.id,p_expected_publication_id:p1.id},"40001");
  const restored=await rpc(a,"site_restore",{p_site_id:site.id,p_publication_id:p1.id,p_expected_revision:revision}); revision=restored.revision;
  assert.deepEqual(restored.payload,fixture);
  assert.equal((await rpc(anon,"site_current_publication",{p_site_id:site.id})).id,p2.id);
  await denied(b,"site_restore",{p_site_id:other.id,p_publication_id:p1.id,p_expected_revision:1},"P0002");
  const p3=await rpc(a,"site_publish",{p_site_id:site.id,p_expected_revision:revision});
  assert.ok(p3.id!==p1.id&&p3.id!==p2.id); assert.deepEqual(p3.payload,p1.payload);
  const history=await rpc(a,"site_history",{p_site_id:site.id,p_limit:2});
  assert.equal(history.length,2); assert.equal(history[0].id,p3.id);
  const historyNext=await rpc(a,"site_history",{p_site_id:site.id,p_before_number:history[1].publication_number,p_limit:2});
  assert.equal(historyNext[0].id,p1.id); assert.deepEqual(historyNext[0],p1);
  await denied(a,"site_history",{p_site_id:site.id,p_limit:51},"22023");
  assert.equal(await rpc(anon,"site_current_publication",{p_site_id:p1.id}),null);
  pass("draft independence, stale revision, restore-to-draft, immutable paginated history, old public ID rejection");
  const restoreSave=await Promise.all([
    a.rpc('site_restore',{p_site_id:site.id,p_publication_id:p1.id,p_expected_revision:revision}),
    a.rpc('site_save_draft',{p_site_id:site.id,p_expected_revision:revision,p_format_version:1,p_payload:fixture}),
  ]);
  assert.equal(restoreSave.filter(r=>!r.error).length,1);assert.equal(restoreSave.find(r=>r.error).error.code,'40001');revision=(await rpc(a,'site_get')).draft.revision;
  assert.equal((await rpc(anon,'site_current_publication',{p_site_id:site.id})).id,p3.id);
  pass('concurrent restore/save admits one draft revision and leaves the active snapshot unchanged');
  const writes=await Promise.all([
    a.rpc("site_save_draft",{p_site_id:site.id,p_expected_revision:revision,p_format_version:1,p_payload:{...fixture,business:{...fixture.business,name:"MS-03-03 test race A"}}}),
    a.rpc("site_save_draft",{p_site_id:site.id,p_expected_revision:revision,p_format_version:1,p_payload:{...fixture,business:{...fixture.business,name:"MS-03-03 test race B"}}}),
  ]);
  assert.equal(writes.filter((r)=>!r.error).length,1); assert.equal(writes.find((r)=>r.error).error.code,"40001");
  revision=(await rpc(a,"site_get")).draft.revision;
  const races=await Promise.all([
    cycleRpc(a,"site_publish",{p_site_id:site.id,p_expected_revision:revision}),
    a.rpc("site_save_draft",{p_site_id:site.id,p_expected_revision:revision,p_format_version:1,p_payload:{...fixture,business:{...fixture.business,name:"MS-03-03 test race next"}}}),
  ]);
  assert.equal(races[1].error,null);
  if(races[0].error) assert.equal(races[0].error.code,"40001");
  else assert.ok(["MS-03-03 test race A","MS-03-03 test race B"].includes(races[0].data.payload.business.name));
  const whole=await rpc(anon,"site_current_publication",{p_site_id:site.id});
  assert.ok(whole?.payload && whole.payload.business.name.startsWith("MS-03-03 test "));
  revision=(await rpc(a,"site_get")).draft.revision;
  const live=await rpc(a,"site_publish",{p_site_id:site.id,p_expected_revision:revision});
  const publishWithdraw=await Promise.all([
    cycleRpc(a,"site_publish",{p_site_id:site.id,p_expected_revision:revision}),
    cycleRpc(a,"site_withdraw",{p_site_id:site.id,p_expected_publication_id:live.id}),
  ]); assert.ok(publishWithdraw.some((r)=>!r.error));assert.ok(publishWithdraw.every(r=>!r.error||r.error.code==='40001'));
  const afterRace=await rpc(anon,"site_current_publication",{p_site_id:site.id});
  assert.ok(afterRace===null||afterRace.id===live.id);
  pass("save/save, publish/save and publish/withdraw serialization without lost or partial documents");
  await rpc(a,"site_withdraw",{p_site_id:site.id,p_expected_publication_id:live.id});
  await rpc(a,"site_withdraw",{p_site_id:site.id,p_expected_publication_id:live.id});
  assert.equal(await rpc(anon,"site_current_publication",{p_site_id:site.id}),null);
  assert.ok((await rpc(a,"site_history",{p_site_id:site.id})).length>=3);
  assert.deepEqual((await rpc(b,"site_get")).site,other);
  pass("withdrawal hides public data, preserves owner history and does not change B");
  return {checks, count:checks.length, siteId:site.id, otherSiteId:other.id};
}
