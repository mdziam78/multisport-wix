// App Router renders source failures as 500. The deployment boundary exposes
// unavailable public projections as 503, including errors before HTML streaming.
// The existing OpenNext handler still renders every page and static asset.
import nextWorker from './.open-next/worker.js';
export * from './.open-next/worker.js';
const worker={
  async fetch(request,env,ctx){
    const path=new URL(request.url).pathname;
    const publicProjection=path.startsWith('/p/')||path.startsWith('/p-pro/')||path.startsWith('/api/media/current/');
    try{
      const response=await nextWorker.fetch(request,env,ctx);
      if(!publicProjection)return response;
      const headers=new Headers(response.headers);headers.set('Cache-Control','no-store');headers.set('X-Robots-Tag','noindex, nofollow');
      return new Response(response.body,{status:response.status>=500?503:response.status,statusText:response.status>=500?'Service Unavailable':response.statusText,headers});
    }catch(error){
      if(!publicProjection)throw error;
      console.error('MS-07-01 public projection unavailable');
      return new Response('Strona jest teraz niedostępna.',{status:503,headers:{'Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8','X-Robots-Tag':'noindex, nofollow'}});
    }
  },
};
export default worker;
