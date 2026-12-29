import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";
import {publicationRoute} from '@/features/publish/model';

export async function proxy(request: NextRequest) {
  const path=request.nextUrl.pathname,host=request.headers.get('host');
  const isolated=process.env.APP_ENV!=='preview'&&process.env.PUBLICATION_HOST_MODE==='isolated';
  const targetHost=isolated&&host?.endsWith('.multisport.test');
  if(process.env.CI==='true'&&host?.endsWith('.multisport.test'))console.error(`MS-07-01 public-proxy isolated=${Number(isolated)} target=${Number(Boolean(targetHost))} forwarded=${Number(request.headers.has('forwarded'))} mismatch=${Number(request.headers.has('x-forwarded-host')&&request.headers.get('x-forwarded-host')!==host)} route=${Number(Boolean(publicationRoute(host,path,process.env.APP_ENV,isolated)))}`);
  if(path.startsWith('/p/')||path.startsWith('/p-pro/')||targetHost){
    const route=publicationRoute(host,path,process.env.APP_ENV,isolated);
    if(!route||request.headers.has('forwarded')||(request.headers.has('x-forwarded-host')&&request.headers.get('x-forwarded-host')!==host))return new NextResponse('Nie znaleziono strony.',{status:404,headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'}});
    // Rewrite transport may replace Host. Carry only the allowlisted original
    // authority; overwrite any client-supplied value on every public request.
    const requestHeaders=new Headers(request.headers);requestHeaders.set('x-ms-publication-host',host!);
    const destination=new URL(`/${route.variant==='pro'?'p-pro':'p'}/${route.slug}`,request.url);
    const response=targetHost?NextResponse.rewrite(destination,{request:{headers:requestHeaders}}):NextResponse.next({request:{headers:requestHeaders}});
    response.headers.set('Cache-Control','no-store');response.headers.set('X-Robots-Tag','noindex, nofollow');return response;
  }
  if(!(path==='/app'||path.startsWith('/app/'))&&!path.startsWith('/auth/')&&!['/logowanie','/rejestracja','/odzyskaj-haslo','/ustaw-haslo'].includes(path))return NextResponse.next();
  return updateSession(request);
}

// Non-Auth surfaces never call updateSession: no cookies/refresh on landing or
// publications. Root matching enables target-host routing only in isolated tests.
export const config = {
  matcher: ["/app/:path*", "/logowanie", "/rejestracja", "/odzyskaj-haslo", "/ustaw-haslo", "/auth/:path*",'/p/:path*','/p-pro/:path*','/:slug','/'],
};
