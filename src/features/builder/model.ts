import type { SiteDocument, Json } from '../sites/types';
import { draft,published } from '../../page-engine/validators.mjs';
export const steps=['Działalność','Oferta','Materiały','Kontakt','Wygląd i podgląd'];
export type BuilderService={name:string;description:string;source:number|null};
export type BuilderFields={name:string;summary:string;about:string;services:BuilderService[];heroAsset:string;heroAlt:string;logoAsset:string;logoAlt:string;email:string;phone:string;website:string;area:string;variant:string;color:string};
function obj(v:Json|undefined):Record<string,Json>{return v&&typeof v==='object'&&!Array.isArray(v)?v:{};}
const str=(v:Json|undefined)=>typeof v==='string'?v:'';
export function fieldsFrom(payload:SiteDocument):BuilderFields {
  const b=obj(payload.business),c=obj(payload.contact),h=obj(payload.hero),l=obj(payload.logo),a=obj(payload.appearance);
  return {name:str(b.name),summary:str(b.summary),about:str(payload.about),services:Array.isArray(payload.services)?payload.services.map((v,i)=>({name:str(obj(v).name),description:str(obj(v).description),source:i})):[],heroAsset:str(h.asset),heroAlt:str(h.alt),logoAsset:str(l.asset),logoAlt:str(l.alt),email:str(c.email),phone:str(c.phone),website:str(c.website),area:str(c.area),variant:str(a.variant),color:str(a.color)};
}
export function mergeFields(original:SiteDocument,value:unknown):SiteDocument {
  if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('Nieprawidłowy formularz.');
  const base=fieldsFrom({}),keys=Object.keys(base),raw=value as Record<string,unknown>;
  if(Object.keys(raw).length!==keys.length||keys.some(k=>!Object.hasOwn(raw,k)))throw new Error('Nieprawidłowe pola formularza.');
  for(const key of keys.filter(k=>k!=='services')) {
    if(typeof raw[key]!=='string'||(raw[key] as string).length>6000)throw new Error('Nieprawidłowe pole.');
    if(/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]|javascript\s*:|data\s*:/i.test(raw[key] as string))throw new Error('Wpisz zwykły tekst, bez HTML, skryptów i osadzonych danych.');
  }
  if(!Array.isArray(raw.services)||raw.services.length>6)throw new Error('Możesz dodać do 6 usług.');
  const f=raw as unknown as BuilderFields;
  const prior=Array.isArray(original.services)?original.services:[],seen=new Set<number>();
  const services=f.services.map(s=>{
    if(!s||typeof s!=='object'||Object.keys(s).sort().join(',')!=='description,name,source'||typeof s.name!=='string'||typeof s.description!=='string'||/[<>]|javascript\s*:|data\s*:/i.test(s.name+s.description))throw new Error('Sprawdź dane usługi.');
    if(s.source!==null){if(!Number.isInteger(s.source)||s.source<0||s.source>=prior.length||seen.has(s.source))throw new Error('Nieprawidłowa kolejność usług.');seen.add(s.source);}
    return {...(s.name.trim()?{name:s.name.trim()}:{}),...(s.description.trim()?{description:s.description.trim()}: {})};
  });
  const p:SiteDocument={...original,schemaVersion:1};
  const business:Record<string,Json>={};if(f.name.trim())business.name=f.name.trim();if(f.summary.trim())business.summary=f.summary.trim();p.business=business;
  if(f.about.trim())p.about=f.about.trim();else delete p.about;
  p.services=services;
  const contact:Record<string,Json>={};for(const k of ['email','phone','website','area'] as const)if(f[k].trim())contact[k]=f[k].trim();p.contact=contact;
  for(const kind of ['hero','logo'] as const){const asset=f[`${kind}Asset`],alt=f[`${kind}Alt`].trim();if(asset||alt)p[kind]={...(asset?{asset}:{}),...(alt?{alt}:{})};else delete p[kind];}
  if(f.logoAsset)p.logo={asset:f.logoAsset,alt:f.logoAlt.trim()};else delete p.logo;
  for(const kind of ['hero','logo'] as const)if(f[`${kind}Asset`]==='demo-gym-v1'&&obj(original[kind]).asset!=='demo-gym-v1')throw new Error('Wgraj własne zdjęcie. Zdjęcie demonstracyjne nie zastępuje Twojego materiału.');
  if(f.variant||f.color)p.appearance={...(f.variant?{variant:f.variant}:{}),...(f.color?{color:f.color}:{})};else delete p.appearance;
  if(Array.isArray(original.pricing))p.pricing=original.pricing.map(price=>{const row=obj(price);const old=row.serviceIndex;if(typeof old!=='number')return price;const index=f.services.findIndex(s=>s.source===old);if(index<0)throw new Error('Nie możesz usunąć usługi powiązanej z cennikiem.');return {...row,serviceIndex:index};});
  if(!draft(p))throw new Error('Sprawdź poprawność pól i limity długości. Puste wymagane pola możesz uzupełnić później.');
  return p;
}
export function missingFields(payload:unknown):{step:number;label:string}[] {
  if(published(payload))return [];
  const p=payload as SiteDocument||{},f=fieldsFrom(p),out:{step:number;label:string}[]=[];
  if(!f.name.trim())out.push({step:0,label:'Nazwa działalności'});if(!f.summary.trim())out.push({step:0,label:'Krótki opis'});
  if(!f.services.length||f.services.some(s=>!s.name.trim()||!s.description.trim()))out.push({step:1,label:'Co najmniej jedna pełna usługa'});
  if(!f.heroAsset||!f.heroAlt.trim())out.push({step:2,label:'Zdjęcie główne i jego opis'});
  if(!f.email&&!f.phone&&!f.website)out.push({step:3,label:'Co najmniej jeden kanał kontaktu'});
  if(!f.variant||!f.color)out.push({step:4,label:'Szablon i kolorystyka'});
  if(!out.length)out.push({step:0,label:'Sprawdź poprawność i limity dokumentu'});return out;
}
