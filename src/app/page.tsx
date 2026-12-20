import { SupabaseConnectionStatus } from "@/lib/supabase/connection-status";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-2 p-6 text-center">
      <h1 className="text-2xl font-semibold">Multisport</h1>
      <p>Aplikacja Next.js działa.</p>
      {process.env.NODE_ENV === "development" && <SupabaseConnectionStatus />}
    </main>
  );
}
