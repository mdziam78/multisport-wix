import { requireIdentity } from '@/features/auth/identity';
import { getOwnedSite } from '@/features/sites/server';
import { listMedia } from '@/features/media/server';
import { fieldsFrom } from '@/features/builder/model';
import { Builder } from '@/features/builder/builder';
import { validatePage } from '@/page-engine/document';
export const dynamic='force-dynamic';
export const metadata={title:'Edytuj swoją stronę | Multisport',robots:{index:false,follow:false}};
export default async function BuilderPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  await requireIdentity();const owned=await getOwnedSite();
  if(owned&&!validatePage(owned.draft.payload,'draft').ok)return <section><h1>Nie można otworzyć tej wersji dokumentu</h1><p>Dane pozostają bez zmian. Skontaktuj się z obsługą.</p></section>;
  const media=await listMedia();
  const query=await searchParams;const step=typeof query.step==='string'&&/^[0-4]$/.test(query.step)?Number(query.step):0;
  return <Builder initialStep={step} initial={fieldsFrom(owned?.draft.payload??{})} initialRevision={owned?.draft.revision??0} initialMedia={media.map(({id,state,width,height})=>({id,state,width,height}))}/>;
}
