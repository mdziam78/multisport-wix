"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { actionOrigin } from "./origin";
import { getIdentity } from "./identity";
import { getFlow } from "./flow";
import { validateAuth, type AuthState } from "./validation";

export async function login(_previous: AuthState, data: FormData): Promise<AuthState> {
  await actionOrigin();
  const values = validateAuth("login", data);
  if (!values.valid) return { errors: values.errors };
  const supabase = await createClient({ useSession: true });
  const { error } = await supabase.auth.signInWithPassword({ email: values.email, password: values.password });
  if (error) return { message: error.status === 429 ? "Zbyt wiele prób. Odczekaj chwilę i spróbuj ponownie." : "Nie udało się zalogować. Sprawdź dane i potwierdzenie adresu e-mail." };
  if (!(await getIdentity(false))) {
    await supabase.auth.signOut({ scope: "local" });
    return { message: "Nie udało się potwierdzić sesji. Spróbuj ponownie." };
  }
  (await getFlow()).destroy();
  redirect("/app");
}

export async function logout(): Promise<void> {
  await actionOrigin();
  // Sign-out is safe and idempotent even when the previous session expired.
  const supabase = await createClient({ useSession: true });
  await supabase.auth.getClaims();
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) redirect("/app?blad=wylogowanie");
  (await getFlow()).destroy();
  redirect("/logowanie");
}
