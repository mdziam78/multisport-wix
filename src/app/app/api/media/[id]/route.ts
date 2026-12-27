import { authorize,BuilderError,failure,privateHeaders } from '@/features/builder/http';
import { listMedia,mediaRuntime,removeMedia } from '@/features/media/server';
import { uuid } from '@/features/sites/validation';
export const dynamic='force-dynamic';
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}) {
  try {await authorize();const {id}=await params;uuid(id);const item=(await listMedia()).find(m=>m.id===id&&m.state==='ready');if(!item)throw new BuilderError(404,'Nie znaleziono pliku.');const {bucket}=await mediaRuntime();const object=await bucket.get(item.object_key);if(!object)throw new BuilderError(503,'Plik niedostępny.');return new Response(object.body,{headers:{...privateHeaders,'Content-Type':item.mime!,'Content-Security-Policy':"default-src 'none'; sandbox",'Content-Length':String(object.size)}});}catch(e){return failure(e);}
}
export async function DELETE(_request:Request,{params}:{params:Promise<{id:string}>}) {
  try{await authorize(true);const {id}=await params;uuid(id);await removeMedia(id);return Response.json({deleted:true},{headers:privateHeaders});}catch(e){return failure(e);}
}
