import 'server-only';
import { getIdentity } from '@/features/auth/identity';
import { actionOrigin } from '@/features/auth/origin';
import { SiteError } from '@/features/sites/validation';
export const privateHeaders = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex, nofollow' };
export class BuilderError extends Error { constructor(public status: number, message: string) { super(message); } }
export async function authorize(write = false) {
  if (!(await getIdentity(!write))) throw new BuilderError(401, 'Zaloguj się na potwierdzone konto.');
  if (write) { try { await actionOrigin(); } catch { throw new BuilderError(403, 'Niedozwolone źródło żądania.'); } }
}
export async function boundedBody(request: Request, limit: number) {
  const declared = request.headers.get('content-length');
  if (declared && (!/^\d+$/.test(declared) || Number(declared)>limit)) throw new BuilderError(413, 'Plik lub dokument przekracza dozwolony rozmiar.');
  if (!request.body) throw new BuilderError(400, 'Brak danych.');
  const reader=request.body.getReader(), chunks: Uint8Array[]=[]; let size=0;
  try { for (;;) { const {value,done}=await reader.read(); if(done) break; size+=value.byteLength; if(size>limit) { await reader.cancel(); throw new BuilderError(413,'Plik lub dokument przekracza dozwolony rozmiar.'); } chunks.push(value); } }
  finally { reader.releaseLock(); }
  const bytes=new Uint8Array(size); let offset=0; for(const c of chunks) { bytes.set(c,offset); offset+=c.length; } return bytes;
}
export function failure(error: unknown) {
  const status=error instanceof BuilderError ? error.status : error instanceof SiteError ? error.kind==='conflict'?409:error.kind==='unauthorized'?401:error.kind==='invalid'?422:503:503;
  return Response.json({message:error instanceof BuilderError || error instanceof SiteError ? error.message : 'Operacja niedostępna. Dane pozostają w formularzu; spróbuj ponownie.'},{status,headers:privateHeaders});
}
