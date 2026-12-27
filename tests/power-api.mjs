import assert from 'node:assert/strict';
import {powerPalettes, balancePalettes, elitePalettes} from '../src/page-engine/appearance.mjs';

export async function runPowerApi(a,b,anon,{variant='power'}={}) {
  const palettes=variant==='elite'?elitePalettes:variant==='balance'?balancePalettes:powerPalettes;
  const rpc=async(sdk,name,args={})=>{const r=await sdk.rpc(name,args);assert.ok(!r.error,`POWER RPC ${name} failed`);return r.data;};
  const initial=await rpc(a,'site_get'), other=await rpc(b,'site_get');
  assert.ok(initial&&other&&initial.site.owner_id!==other.site.owner_id,'POWER needs two different controlled site owners');
  assert.ok(/^MS-(03-03|06-01|04-01|04-02|04-03) /.test(initial.draft.payload.business?.name??''),'Appearance tests only change marked synthetic drafts');
  const history=await rpc(a,'site_history',{p_site_id:initial.site.id,p_limit:50});
  const publication=await rpc(anon,'site_current_publication',{p_site_id:initial.site.id});
  let count=0;
  try {
    for(const color of Object.keys(palettes)) {
      const current=await rpc(a,'site_get');
      const payload={...current.draft.payload,appearance:{variant,color}};
      const saved=await rpc(a,'site_save_draft',{p_site_id:initial.site.id,p_expected_revision:current.draft.revision,p_format_version:1,p_payload:payload});
      assert.deepEqual(saved.payload,payload);
      assert.deepEqual((await rpc(a,'site_get')).draft.payload,payload);
      assert.deepEqual(await rpc(anon,'site_current_publication',{p_site_id:initial.site.id}),publication);
      assert.deepEqual(await rpc(a,'site_history',{p_site_id:initial.site.id,p_limit:50}),history);count++;
    }
    const current=await rpc(a,'site_get');
    for(const appearance of [{variant:'balance',color:'lime'},{variant:'power',color:'energy'},{variant:'reference',color:'blue'},{variant:'power',color:'lime',css:'color:red'},...(variant==='balance'?[{variant:'power',color:'sage'},{variant:'balance',color:'unknown'},{variant:'elite',color:'sage'},{variant:'balance',color:'sage',css:'color:red'}]:[]),...(variant==='elite'?[...Object.keys({...powerPalettes,...balancePalettes}).map(color=>({variant:'elite',color})),{variant:'unknown',color:'gold'},{variant:'elite',color:'__proto__'},{variant:'power',color:'gold'},{variant:'balance',color:'ivory'},{variant:'elite',color:'gold',css:'color:red'}]:[])]) {
      const r=await a.rpc('site_save_draft',{p_site_id:initial.site.id,p_expected_revision:current.draft.revision,p_format_version:1,p_payload:{...current.draft.payload,appearance}});
      assert.equal(r.error?.code,'22023');assert.deepEqual(await rpc(a,'site_get'),current);count++;
    }
    for(const [sdk,code] of [[b,'P0002'],[anon,'42501']]) {
      const r=await sdk.rpc('site_save_draft',{p_site_id:initial.site.id,p_expected_revision:current.draft.revision,p_format_version:1,p_payload:current.draft.payload});
      assert.equal(r.error?.code,code);assert.deepEqual(await rpc(a,'site_get'),current);count++;
    }
    const stale=await a.rpc('site_save_draft',{p_site_id:initial.site.id,p_expected_revision:Math.max(1,current.draft.revision-1),p_format_version:1,p_payload:current.draft.payload});
    assert.equal(stale.error?.code,'40001');assert.deepEqual(await rpc(a,'site_get'),current);count++;
    const alternatives=Object.keys(palettes).slice(0,2).map(color=>({...current.draft.payload,appearance:{variant,color}}));
    const race=await Promise.all(alternatives.map(payload=>a.rpc('site_save_draft',{p_site_id:initial.site.id,p_expected_revision:current.draft.revision,p_format_version:1,p_payload:payload})));
    assert.equal(race.filter(r=>!r.error).length,1);assert.equal(race.filter(r=>r.error?.code==='40001').length,1);count++;
    assert.deepEqual(await rpc(b,'site_get'),other);
    assert.deepEqual(await rpc(a,'site_history',{p_site_id:initial.site.id,p_limit:50}),history);
    assert.deepEqual(await rpc(anon,'site_current_publication',{p_site_id:initial.site.id}),publication);count++;
  } finally {
    // Restore only the original appearance through ordinary owner RPC/CAS.
    // No snapshot is rewritten/deleted, and no active pointer is changed.
    const current=await rpc(a,'site_get');
    const payload={...current.draft.payload};
    if(Object.hasOwn(initial.draft.payload,'appearance')) payload.appearance=initial.draft.payload.appearance;
    else delete payload.appearance;
    await rpc(a,'site_save_draft',{p_site_id:initial.site.id,p_expected_revision:current.draft.revision,p_format_version:1,p_payload:payload});
    assert.deepEqual((await rpc(a,'site_get')).draft.payload,initial.draft.payload);
  }
  console.log(`${variant.toUpperCase()} actual A/B/anon API: ${count} checks passed`);return count;
}
