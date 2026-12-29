import 'server-only';
import { cache } from 'react';
import { headers } from 'next/headers';
import { notFound,permanentRedirect } from 'next/navigation';
import { PageRenderer, type MediaResolver } from '@/page-engine/renderer';
import { validatePage } from '@/page-engine/document';
import { mediaRuntime } from '@/features/media/server';
import { BuilderError } from '@/features/builder/http';
import { activeCampaign,publicClient,resolvePublication } from './server';
import { environmentPublicAddress,trustedPublicHost,validSlug } from './model';
import type { AddressVariant } from './types';
import { FreeFooter } from './campaign';

export function environmentAddress(slug:string,variant:AddressVariant){
  return environmentPublicAddress(slug,variant,process.env.APP_ENV);
}
// React cache is request-scoped memoization for metadata + render, never a
// shared Next Data Cache. Every new HTTP request rechecks the active pointer.
const load=cache(async(slug:string,requested:AddressVariant)=>{
  const h=await headers(),validatedHost=h.get('x-ms-publication-host'),host=validatedHost??h.get('host');
  if(process.env.CI==='true'&&host?.endsWith('.multisport.test'))console.error(`MS-07-01 public-page tagged=${Number(Boolean(validatedHost))} allowed=${Number(trustedPublicHost(host,process.env.APP_ENV,process.env.PUBLICATION_HOST_MODE==='isolated'))} forwarded=${Number(h.has('forwarded'))} mismatch=${Number(h.has('x-forwarded-host')&&h.get('x-forwarded-host')!==host)}`);
  // Proxy validates Host and incoming Forwarded fields before unconditionally
  // replacing this internal request header. A rewrite's transport authority
  // is not the original public authority. Direct header input never selects it.
  if(!validSlug(slug)||!trustedPublicHost(host,process.env.APP_ENV,process.env.PUBLICATION_HOST_MODE==='isolated')||(!validatedHost&&(h.has('forwarded')||(h.has('x-forwarded-host')&&h.get('x-forwarded-host')!==host))))return null;
  const current=await resolvePublication(slug);if(!current)return null;
  if(requested==='pro'&&current.variant!=='pro')return null;
  const address=(variant:AddressVariant)=>environmentPublicAddress(slug,variant,process.env.APP_ENV,host??'',process.env.PUBLICATION_HOST_MODE==='isolated');
  if(requested==='free'&&current.variant==='pro')return {redirect:address('pro')} as const;
  const validated=validatePage(current.publication.payload);if(!validated.ok)throw new BuilderError(503,'Publikacja niedostępna.');
  const document=validated.document;
  const images=[document.hero,...(document.logo?[document.logo]:[]),...(document.gallery??[])];
  const assets=new Map<string,{src:string;width:number;height:number}>();
  const client=publicClient(),{bucket}=await mediaRuntime();
  for(const image of images){
    if(assets.has(image.asset))continue;
    if(!image.asset.startsWith('media:'))throw new BuilderError(503,'Nieprawidłowe medium publikacji.');
    const id=image.asset.slice(6);
    const {data,error}=await client.rpc('media_current',{p_site_id:current.publication.site_id,p_id:id});
    if(error||!data?.width||!data.height||!await bucket.head(data.object_key))throw new BuilderError(503,'Medium publikacji jest niedostępne.');
    assets.set(image.asset,{src:`/api/media/current/${current.publication.site_id}/${id}`,width:data.width,height:data.height});
  }
  const resolver:MediaResolver=id=>{const asset=assets.get(id);if(!asset)throw new BuilderError(503,'Nieprawidłowe medium.');return asset;};
  // PRO neither queries campaign storage nor renders its component or assets.
  const campaign=current.variant==='free'?await activeCampaign(slug):null;
  return {document,resolver,campaign,url:address(current.variant),variant:current.variant} as const;
});
export async function publicationMetadata(slug:string,variant:AddressVariant){
  const result=await load(slug,variant);
  if(!result||'redirect' in result)return {title:'Strona niedostępna',robots:{index:false,follow:false}};
  return {title:result.document.business.name,description:result.document.business.summary,alternates:{canonical:result.url},robots:{index:false,follow:false}};
}
export async function PublicProjection({slug,variant}:{slug:string;variant:AddressVariant}){
  const result=await load(slug,variant);if(!result)notFound();if(typeof result.redirect==='string')permanentRedirect(result.redirect);
  return <main><PageRenderer document={result.document} resolveMedia={result.resolver}/>{result.variant==='free'&&<FreeFooter campaign={result.campaign}/>}</main>;
}
