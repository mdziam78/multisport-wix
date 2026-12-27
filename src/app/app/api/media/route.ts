import { authorize,boundedBody,failure,privateHeaders } from '@/features/builder/http';
import { listMedia,mediaRuntime,mutateMedia,removeMedia } from '@/features/media/server';
import { cleanImage } from '@/features/media/image';
export const dynamic='force-dynamic';
export async function GET() {try {await authorize();const items=await listMedia();return Response.json({items:items.map(({id,state,mime,width,height,bytes,created_at})=>({id,state,mime,width,height,bytes,created_at}))},{headers:privateHeaders});}catch(e){return failure(e);}}
export async function POST(request:Request) {
  let reservation:string|undefined;
  try {
    await authorize(true);const {bucket,capability}=await mediaRuntime();
    const item=await mutateMedia(capability,'reserve');reservation=item.id;
    const image=cleanImage(await boundedBody(request,5242880),request.headers.get('content-type')??'');
    await bucket.put(item.object_key,image.bytes,{httpMetadata:{contentType:image.mime,cacheControl:'private, no-store'}});
    // R2 put succeeded before ready. Failed finalization remains pending and is
    // cleaned by delete+forget; a failed cleanup retains a counted orphan.
    await mutateMedia(capability,'finish',item.id,{mime:image.mime,width:image.width,height:image.height,bytes:image.bytes.length});
    return Response.json({id:item.id,width:image.width,height:image.height,mime:image.mime},{status:201,headers:privateHeaders});
  }catch(e){if(reservation){try{await removeMedia(reservation);}catch{/* counted pending/deleting orphan remains available for explicit retry */}}return failure(e);}
}
