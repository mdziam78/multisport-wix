import assert from 'node:assert/strict';
import { pageCorpus } from './page-corpus.mjs';
export async function runPageCorpus(a, anon) {
  let count=0;
  const get=async()=>{const r=await a.rpc('site_get');assert.equal(r.error,null);return r.data;};
  for(const entry of pageCorpus) {
    const before=await get();
    const saved=await a.rpc('site_save_draft',{p_site_id:before.site.id,p_expected_revision:before.draft.revision,p_format_version:1,p_payload:entry.payload});
    assert.equal(!saved.error,entry.draft,`DB draft corpus ${entry.name}`);
    if(!entry.draft) {assert.equal(saved.error.code,'22023');assert.deepEqual(await get(),before);}
    else {
      const history=await a.rpc('site_history',{p_site_id:before.site.id});assert.equal(history.error,null);
      const pointer=(await get()).site.active_publication_id;
      const published=await a.rpc('site_publish',{p_site_id:before.site.id,p_expected_revision:saved.data.revision});
      assert.equal(!published.error,entry.published,`DB publication corpus ${entry.name}`);
      if(!entry.published) {
        assert.equal(published.error.code,'22023');
        assert.equal((await get()).site.active_publication_id,pointer);
        assert.deepEqual((await a.rpc('site_history',{p_site_id:before.site.id})).data,history.data);
      } else {
        assert.deepEqual(published.data.payload,entry.payload);
        assert.deepEqual((await anon.rpc('site_current_publication',{p_site_id:before.site.id})).data.payload,entry.payload);
        assert.equal((await a.rpc('site_withdraw',{p_site_id:before.site.id,p_expected_publication_id:published.data.id})).error,null);
      }
    }
    count++;
  }
  // Leave a clearly marked valid synthetic draft, never an active publication.
  const before=await get();
  const payload=structuredClone(pageCorpus[0].payload); payload.business.name='MS-03-03 test corpus';
  assert.equal((await a.rpc('site_save_draft',{p_site_id:before.site.id,p_expected_revision:before.draft.revision,p_format_version:1,p_payload:payload})).error,null);
  console.log(`PASS ${count} shared corpus cases against real draft/publication RPC, rollback and public projection`);
  return count;
}
