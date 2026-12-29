import type { SiteDocument } from '@/features/sites/types';
import type { PublicationStatus } from './types';
import { getPublicationHistory } from '@/features/sites/server';
import { PublicationForm } from './publication-form';
import { getOwnedSite } from '@/features/sites/server';
export async function PublicationPanel({status,revision,payload}:{status:PublicationStatus;revision:number;payload:SiteDocument}){
  const owned=await getOwnedSite();
  const history=owned?(await getPublicationHistory(owned.site.id)??[]):[];
  return <PublicationForm key={status.epoch+':'+revision+':'+status.licenseVersion} initial={status} revision={revision} payload={payload} history={history.map(p=>({id:p.id,publication_number:p.publication_number,published_at:p.published_at}))} preview={process.env.APP_ENV==='preview'}/>;
}
