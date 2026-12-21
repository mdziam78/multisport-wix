export type AuthMode = "login" | "register" | "recover" | "password";
export type AuthState = {
  message?: string;
  success?: boolean;
  errors?: Partial<Record<"email" | "password" | "confirmation", string>>;
};

export function validateAuth(mode: AuthMode, data: FormData) {
  const email = String(data.get("email") ?? "").trim();
  const password = String(data.get("password") ?? "");
  const confirmation = String(data.get("confirmation") ?? "");
  const errors: NonNullable<AuthState["errors"]> = {};
  if (mode !== "password" && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))
    errors.email = "Wpisz poprawny adres e-mail.";
  if (mode !== "recover" && (password.length < (mode === "login" ? 1 : 12) || password.length > 128))
    errors.password = mode === "login" ? "Wpisz hasło (do 128 znaków)." : "Hasło musi mieć od 12 do 128 znaków.";
  if ((mode === "register" || mode === "password") && confirmation !== password)
    errors.confirmation = "Hasła muszą być takie same.";
  return { email, password, errors, valid: Object.keys(errors).length === 0 };
}
