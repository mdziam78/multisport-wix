import test from 'node:test';
import assert from 'node:assert/strict';
import {fieldsFrom,mergeFields,missingFields} from '../src/features/builder/model.ts';
import {fullExample} from '../src/page-engine/examples.ts';
import {validatePage} from '../src/page-engine/document.ts';
test('empty fields save incomplete document without fabricated data',()=>{const p=mergeFields({},fieldsFrom({}));assert.equal(validatePage(p,'draft').ok,true);assert.equal(validatePage(p).ok,false);assert.equal(p.hero,undefined);assert.equal(p.appearance,undefined);assert.equal(missingFields(p).length,6);});
test('preserves gallery, prices and their service identity on reorder',()=>{const p=structuredClone(fullExample),f=fieldsFrom(p);f.services.reverse();const result=mergeFields(p,f);assert.deepEqual(result.gallery,p.gallery);assert.equal(result.pricing[0].serviceIndex,f.services.findIndex(s=>s.source===p.pricing[0].serviceIndex));assert.equal(validatePage(result).ok,true);});
test('cannot delete priced service or smuggle ownership/HTML/unknown fields',()=>{const f=fieldsFrom(fullExample);assert.throws(()=>mergeFields(fullExample,{...f,services:[]}));assert.throws(()=>mergeFields({}, {...fieldsFrom({}),owner_id:'foreign'}));assert.throws(()=>mergeFields({}, {...fieldsFrom({}),name:'<script>1</script>'}));});
test('no new demo fallback; owned identifiers are structurally valid with referential checks in RPC',()=>{const f=fieldsFrom({});f.heroAsset='demo-gym-v1';assert.throws(()=>mergeFields({},f));f.heroAsset='media:00000000-0000-4000-8000-000000000001';const p=mergeFields({},f);assert.equal(validatePage(p,'draft').ok,true);assert.equal(p.hero.asset,f.heroAsset);});
