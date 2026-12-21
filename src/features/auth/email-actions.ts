"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { actionOrigin } from "./origin";
import { getIdentity } from "./identity";
import { beginFlow, getFlow, getRecoveryIdentity } from "./flow";
import { validateAuth, type AuthState } from "./validation";

export async function register(_previous: AuthState, data: FormData): Promise<AuthState> {
  const origin = await actionOrigin();
  const values = validateAuth("register", data);
  if (!values.valid) return { errors: values.errors };
  if (await getIdentity(false)) redirect("/app");
  (await getFlow()).destroy();
  const supabase = await createClient({ useSession: true });
  const { data: result, error } = await supabase.auth.signUp({ email: values.email, password: values.password, options: { emailRedirectTo: `${origin}/auth/confirm` } });
  if (result.session) {
    // Fail closed if project confirmation settings were accidentally weakened.
    await supabase.auth.signOut({ scope: "local" });
    return { message: "Nie można teraz bezpiecznie utworzyć konta. Spróbuj później." };
  }
  if (error && error.code !== "user_already_exists") return { message: error.status === 429 ? "Zbyt wiele prób. Odczekaj przed ponownym zgłoszeniem." : "Nie udało się zgłosić rejestracji. Spróbuj później." };
  if (!error) await beginFlow("signup");
  return { success: true, message: "Jeśli rejestracja na ten adres jest możliwa, otrzymasz wiadomość. Potwierdź e-mail, otwierając link w tej samej przeglądarce. Sprawdź również spam." };
}

export async function recover(_previous: AuthState, data: FormData): Promise<AuthState> {
  const origin = await actionOrigin();
  const values = validateAuth("recover", data);
  if (!values.valid) return { errors: values.errors };
  (await getFlow()).destroy();
  const supabase = await createClient({ useSession: true });
  const { error } = await supabase.auth.resetPasswordForEmail(values.email, { redirectTo: `${origin}/auth/confirm` });
  if (!error) await beginFlow("recovery");
  // The same reply for existing/unknown addresses and delivery restrictions.
  return { success: true, message: "Jeśli konto istnieje i wysyłka jest dostępna, otrzymasz link do resetu hasła. Otwórz go w tej samej przeglądarce. Sprawdź spam; przed ponowieniem odczekaj co najmniej minutę." };
}

export async function updatePassword(_previous: AuthState, data: FormData): Promise<AuthState> {
  await actionOrigin();
  const identity = await getRecoveryIdentity(false);
  if (!identity) return { message: "Link jest nieprawidłowy lub wygasł. Poproś o nowy link do resetu." };
  const values = validateAuth("password", data);
  if (!values.valid) return { errors: values.errors };
  const { error } = await identity.supabase.auth.updateUser({ password: values.password });
  if (error) return { message: error.code === "same_password" ? "Wybierz hasło inne niż dotychczasowe." : "Nie udało się zmienić hasła. Spróbuj ponownie lub poproś o nowy link." };
  identity.flow.destroy();
  const { error: logoutError } = await identity.supabase.auth.signOut({ scope: "global" });
  if (logoutError) redirect("/auth/blad?powod=sesja");
  redirect("/logowanie?status=haslo-zmienione");
}
