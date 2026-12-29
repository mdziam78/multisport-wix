import type { Publication, PublicPublication } from '../sites/types';
export type AddressVariant='free'|'pro';
export type PublicationStatus={epoch:number;slug:string|null;variant:AddressVariant;locked:boolean;licenseVersion:number;tier:'free'|'pro';expiresAt:string|null;available:boolean;publication:Publication|null};
export type PublicPage={slug:string;variant:AddressVariant;publication:PublicPublication};
export type PublicationCommand={op:'reserve'|'publish'|'withdraw'|'variant';epoch:number;revision:number;licenseVersion:number;requestId:string;variant:AddressVariant;slug?:string;publicationId:string|null};
