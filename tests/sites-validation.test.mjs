import test from "node:test";
import assert from "node:assert/strict";
import { document, revision, uuid, databaseError, SiteError } from "../src/features/sites/validation.ts";

test("rejects unsafe JS values before serializing to an RPC",()=>{
  const circular={}; circular.self=circular;
  for(const payload of [circular,{value:undefined},{n:NaN},{date:new Date()},[1],null,{value:1n}])
    assert.throws(()=>document(payload,1),SiteError);
  assert.doesNotThrow(()=>document({text:"ą",array:[1,true,null,{nested:"ok"}]},1));
});
test("validates format, UTF-8 budget, UUID and safe optimistic revision",()=>{
  assert.throws(()=>document({text:"ą".repeat(131073)},1),SiteError);
  assert.throws(()=>document({},2),SiteError);
  for(const value of [0,-1,1.5,NaN,Number.MAX_SAFE_INTEGER+1,"1",null]) assert.throws(()=>revision(value),SiteError);
  assert.doesNotThrow(()=>revision(1)); assert.doesNotThrow(()=>uuid(crypto.randomUUID()));
  assert.throws(()=>uuid("not-an-id"),SiteError);
});
test("database failures expose stable generic categories, never server details",()=>{
  for(const [code,kind] of [["42501","unauthorized"],["P0002","not_found"],["40001","conflict"],["23514","invalid"],["XX000","unavailable"]]){
    assert.throws(()=>databaseError({code,message:"private database details"}),e=>e.kind===kind&&!e.message.includes("private"));
  }
  assert.doesNotThrow(()=>databaseError(null));
});
