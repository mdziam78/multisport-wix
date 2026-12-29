export const reservedSlugs = ['app','api','auth','logowanie','rejestracja','odzyskaj-haslo','ustaw-haslo','page-engine','power','balance','elite','design-system','p','p-pro','www','multisport','admin','support','pomoc','kontakt','kontakty','cennik','szablony','mail','email','smtp','ftp','cdn','assets','static','media','status','preview','staging','test','localhost','autodiscover','wpad','robots','sitemap','favicon','publish-media','images','page-engine-media'];
export function validSlug(value: unknown): value is string {
  return typeof value==='string' && value.length>=3 && value.length<=40 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && /[a-z]/.test(value) && !value.startsWith('xn--') && !reservedSlugs.includes(value);
}
export function suggestSlug(value: string) {
  const polish:Record<string,string>={'ą':'a','ć':'c','ę':'e','ł':'l','ń':'n','ó':'o','ś':'s','ź':'z','ż':'z'};
  return value.trim().toLowerCase().replace(/[ąćęłńóśźż]/g,c=>polish[c]).replace(/\s+/g,'-').replace(/-+/g,'-');
}
export const previewPublicOrigin='https://multisport-wix-preview.mdziam.workers.dev';
export function publicAddress(slug:string,variant:'free'|'pro',preview=true) {
  if(!validSlug(slug))throw new Error('Nieprawidłowy adres.');
  return preview ? `${previewPublicOrigin}/${variant==='pro'?'p-pro':'p'}/${slug}` : variant==='pro'?`https://${slug}.multisport.pl/`:`https://www.multisport.pl/${slug}`;
}
export function trustedPublicHost(host:string|null,environment:string|undefined,isolated=false):boolean {
  if(!host||host.includes(',')||host.endsWith('.')||/[\s/@%\\]/.test(host))return false;
  if(environment==='preview')return host==='multisport-wix-preview.mdziam.workers.dev';
  if(host==='localhost:3000'||host==='localhost:3001'||host==='127.0.0.1:3000')return true;
  if(!isolated)return false;
  return host==='www.multisport.test'||(host.endsWith('.multisport.test')&&validSlug(host.slice(0,-'.multisport.test'.length)));
}
export function publicationRoute(host:string|null,path:string,environment:string|undefined,isolated=false):{slug:string;variant:'free'|'pro'}|null {
  if(!trustedPublicHost(host,environment,isolated)||path.includes('%'))return null;
  if(environment!=='preview'&&isolated&&host?.endsWith('.multisport.test')){
    if(host==='www.multisport.test'){const slug=path.slice(1);return path.startsWith('/')&&validSlug(slug)?{slug,variant:'free'}:null;}
    const slug=host.slice(0,-'.multisport.test'.length);return path==='/'&&validSlug(slug)?{slug,variant:'pro'}:null;
  }
  const match=path.match(/^\/(p|p-pro)\/([^/]+)$/);if(!match||!validSlug(match[2]))return null;
  return {slug:match[2],variant:match[1]==='p'?'free':'pro'};
}
export function environmentPublicAddress(slug:string,variant:'free'|'pro',environment:string|undefined,host='localhost:3000',isolated=false){
  if(environment==='preview')return publicAddress(slug,variant);
  if(isolated&&trustedPublicHost(host,environment,true)&&host.endsWith('.multisport.test'))return publicAddress(slug,variant,false).replace('https://','http://').replace('multisport.pl','multisport.test');
  return publicAddress(slug,variant).replace(previewPublicOrigin,'http://localhost:3000');
}
export function campaignConfig(value: unknown): value is {graphic:'multisport-mark'|'demo-gym-v1';heading:string;description:string;cta:string;url:string} {
  if(!value||typeof value!=='object'||Array.isArray(value))return false;
  const c=value as Record<string,unknown>;
  if(Object.keys(c).sort().join(',')!=='cta,description,graphic,heading,url'||Object.values(c).some(v=>typeof v!=='string'))return false;
  return ['multisport-mark','demo-gym-v1'].includes(c.graphic as string) && [['heading',120],['description',500],['cta',60]].every(([k,max])=>{const s=c[String(k)] as string;return s.trim().length>0&&Array.from(s).length<=Number(max)&&!/[<>\p{Cc}]/u.test(s);}) && (c.url as string).length<=2048 && /^https:\/\/(?:www\.)?(?:multisport|fitguru|venoos)\.pl(?:\/[A-Za-z0-9._~!$&'()*+,;=:@/-]*)?$/.test(c.url as string);
}
