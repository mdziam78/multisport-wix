import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { validatePage } from '../src/page-engine/document.ts';
import { draftSchema, publishedSchema, mediaManifest } from '../src/page-engine/schema.mjs';
import { pageCorpus } from './page-corpus.mjs';
for (const entry of pageCorpus) test('Page schema: '+entry.name,()=>{
  for (const mode of ['draft','published']) {
    const snapshot=JSON.stringify(entry.payload);
    assert.equal(validatePage(entry.payload,mode).ok,entry[mode],mode);
    assert.equal(JSON.stringify(entry.payload),snapshot,'validation must not coerce/mutate');
  }
});
test('Migration embeds exact canonical schema; static media exist',()=>{
  const migration=readdirSync('supabase/migrations').filter(x=>x.endsWith('_balance_appearance.sql')).sort().at(-1);
  const sql=readFileSync('supabase/migrations/'+migration,'utf8');
  const embedded=JSON.parse(sql.match(/\$json\$(.*?)\$json\$/s)[1]);
  assert.deepEqual(embedded,{draft:draftSchema,published:publishedSchema});
  for(const image of Object.values(mediaManifest.assets)) assert.ok(readFileSync('public'+image.src).length>1000);
});
