import { minimalExample, fullExample } from '../src/page-engine/examples.ts';
const base = () => structuredClone(minimalExample);
export const pageCorpus = [
  { name: 'minimum', payload: base(), draft: true, published: true },
  { name: 'full', payload: fullExample, draft: true, published: true },
  { name: 'initial', payload: {}, draft: true, published: false },
  { name: 'incomplete', payload: {schemaVersion:1,business:{name:'Nazwa'}}, draft:true,published:false },
];
function add(name, mutate, draft=false,published=false) { const payload=base(); mutate(payload); pageCorpus.push({name,payload,draft,published}); }
add('unknown version',p=>p.schemaVersion=2);
add('unknown field',p=>p.owner_id='private');
add('legacy',p=>{delete p.schemaVersion;p._test='MS-03-02';});
add('blank name',p=>p.business.name=' \n\t');
add('unicode blank NEL',p=>p.business.name='\u0085');
add('unicode blank BOM',p=>p.business.name='\ufeff');
add('too long name',p=>p.business.name='a'.repeat(101));
add('unicode boundary',p=>p.business.name='ą😀'.repeat(50),true,true);
add('unicode over limit',p=>p.business.name='😀'.repeat(101));
add('blank summary',p=>p.business.summary='');
add('too long summary',p=>p.business.summary='a'.repeat(501));
add('no service',p=>p.services=[],true,false);
add('seven services',p=>p.services=Array.from({length:7},()=>p.services[0]));
add('six services',p=>p.services=Array.from({length:6},()=>p.services[0]),true,true);
add('bad service type',p=>p.services[0].name=7);
add('bad service field',p=>p.services[0].html='<div>');
add('long service',p=>p.services[0].description='a'.repeat(1001));
add('no hero',p=>delete p.hero,true,false);
add('unknown asset',p=>p.hero.asset='https://attacker.test/a');
add('traversal asset',p=>p.hero.asset='../private');
add('empty alt',p=>p.hero.alt='');
add('decorative logo',p=>p.logo={asset:'demo-gym-v1',alt:''},true,true);
add('seven gallery images',p=>p.gallery=Array.from({length:7},()=>p.hero));
add('six gallery images',p=>p.gallery=Array.from({length:6},()=>p.hero),true,true);
add('empty optional sections',p=>{p.gallery=[];p.pricing=[];p.about='';},true,true);
add('long about',p=>p.about='a'.repeat(3001));
add('no contact',p=>p.contact={},true,false);
for (const email of ['a','x@y','a\r\n@example.test','<x>@example.test']) add('invalid email '+JSON.stringify(email),p=>p.contact={email});
add('phone',p=>p.contact={phone:'+48 123 456 789'},true,true);
add('phone scheme',p=>p.contact={phone:'javascript:1'});
add('contact URL',p=>p.contact={website:'https://example.test/a?b=c#ok'},true,true);
for (const website of ['javascript:alert(1)','data:text/html,x','file:///etc','//example.test','http://example.test','https://user:pass@example.test','https://example.test\\@evil.test','https://example.test/\n','https://example.test/"onload="x']) add('invalid URL '+JSON.stringify(website),p=>p.contact={website});
add('pricing valid',p=>p.pricing=[{serviceIndex:0,amount:0,currency:'PLN'}],true,true);
add('pricing maximum',p=>p.pricing=[{serviceIndex:0,amount:100000000,currency:'PLN'}],true,true);
add('pricing missing service',p=>p.pricing=[{serviceIndex:1,amount:1,currency:'PLN'}]);
add('pricing duplicate',p=>p.pricing=[{serviceIndex:0,amount:1,currency:'PLN'},{serviceIndex:0,amount:2,currency:'PLN'}]);
add('pricing negative',p=>p.pricing=[{serviceIndex:0,amount:-1,currency:'PLN'}]);
add('pricing decimal',p=>p.pricing=[{serviceIndex:0,amount:1.5,currency:'PLN'}]);
add('pricing wrong currency',p=>p.pricing=[{serviceIndex:0,amount:1,currency:'EUR'}]);
add('template unsupported',p=>p.appearance.variant='POWER');
add('CSS unsupported',p=>p.appearance.color='red;display:none');
add('escaped markup is text',p=>{p.business.name='<script>alert(1)</script>';p.about='<img src=x onerror=alert(1)>';},true,true);
add('oversize',p=>p.about='a'.repeat(262145));
for (const payload of [null,[],true,42,'scalar']) pageCorpus.push({name:'invalid root '+JSON.stringify(payload),payload,draft:false,published:false});
for (const color of ['lime','blue','violet','coral','graphite']) add('POWER '+color,p=>p.appearance={variant:'power',color},true,true);
for (const variant of ['balance','elite','POWER','unknown']) add('unavailable template '+variant,p=>p.appearance={variant,color:'lime'});
for (const color of ['energy','unknown','#fff','Limonka','red;display:none']) add('invalid POWER palette '+color,p=>p.appearance={variant:'power',color});
add('reference palette mismatch',p=>p.appearance={variant:'reference',color:'lime'});
add('appearance empty draft',p=>p.appearance={},true,false);
add('appearance partial POWER',p=>p.appearance={variant:'power'},true,false);
add('appearance partial palette',p=>p.appearance={color:'violet'},true,false);
add('appearance arbitrary CSS',p=>p.appearance={variant:'power',color:'lime',css:'display:none'});
for (const color of ['sage','teal','lavender','terracotta','navy']) {
  add('BALANCE '+color,p=>p.appearance={variant:'balance',color},true,true);
  add('POWER rejects BALANCE '+color,p=>p.appearance={variant:'power',color});
  add('reference rejects BALANCE '+color,p=>p.appearance={variant:'reference',color});
}
for (const color of ['lime','blue','violet','coral','graphite','energy','unknown','#fff','Szałwia','__proto__']) add('invalid BALANCE '+color,p=>p.appearance={variant:'balance',color});
add('appearance partial BALANCE',p=>p.appearance={variant:'balance'},true,false);
add('appearance partial BALANCE palette',p=>p.appearance={color:'sage'},true,false);
add('BALANCE arbitrary CSS',p=>p.appearance={variant:'balance',color:'sage',css:'display:none'});
for (const color of ['gold','sky','burgundy','emerald','ivory']) {
  add('ELITE '+color,p=>p.appearance={variant:'elite',color},true,true);
  for (const variant of ['power','balance','reference']) add(variant+' rejects ELITE '+color,p=>p.appearance={variant,color});
}
for (const color of ['lime','blue','violet','coral','graphite','sage','teal','lavender','terracotta','navy','energy','unknown','#fff','Złoto','__proto__']) add('invalid ELITE '+color,p=>p.appearance={variant:'elite',color});
add('appearance partial ELITE',p=>p.appearance={variant:'elite'},true,false);
add('appearance partial ELITE palette',p=>p.appearance={color:'gold'},true,false);
add('ELITE arbitrary CSS',p=>p.appearance={variant:'elite',color:'gold',css:'display:none'});
for(const asset of ['media:../private','media:00000000-0000-4000-8000-00000000000g','media:123','media:https://attacker.test/a','media:00000000-0000-4000-8000-000000000001/other','data:image/png;base64,AAAA']) add('invalid owner media '+asset,p=>p.hero.asset=asset);
