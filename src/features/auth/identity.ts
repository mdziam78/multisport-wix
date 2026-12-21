import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function getIdentity(readOnly = true) {
  const supabase = await createClient({ readOnly, useSession: true });
  const { data: verified, error } = await supabase.auth.getClaims();
  if (error || !verified?.claims.sub) return null;
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user?.email_confirmed_at || user.is_anonymous || user.id !== verified.claims.sub) return null;
  return { supabase, user, claims: verified.claims };
}

export async function requireIdentity(readOnly = true) {
  const identity = await getIdentity(readOnly);
  if (!identity) redirect("/logowanie");
  return identity;
}
