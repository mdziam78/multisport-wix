import { SupabaseConnectionStatus } from "@/lib/supabase/connection-status";
import { isDevelopmentSurface } from "@/lib/development-surface";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-2 p-6 text-center">
      <h1 className="text-2xl font-semibold">Multisport</h1>
      <p>Aplikacja Next.js działa.</p>
      {process.env.NODE_ENV === "development" && <SupabaseConnectionStatus />}
      {isDevelopmentSurface() && (
        <Link
          href="/design-system"
          className="text-sm underline underline-offset-4"
        >
          Design System / ENERGY
        </Link>
      )}
    </main>
  );
}
