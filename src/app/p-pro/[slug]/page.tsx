import { PublicProjection,publicationMetadata } from '@/features/publish/public-page';
export const dynamic='force-dynamic';
export const revalidate=0;
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){return publicationMetadata((await params).slug,'pro');}
export default async function PublishedPro({params}:{params:Promise<{slug:string}>}){return <PublicProjection slug={(await params).slug} variant="pro"/>;}
