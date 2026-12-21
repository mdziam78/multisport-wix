"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldLabel, FieldError } from "@/components/ui/field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { validateAuth, type AuthMode, type AuthState } from "./validation";

const labels = { login: "Zaloguj się", register: "Załóż konto", recover: "Wyślij link do resetu", password: "Zapisz nowe hasło" };

export function AuthForm({ mode, action }: { mode: AuthMode; action: (state: AuthState, data: FormData) => Promise<AuthState> }) {
  const [state, formAction, pending] = useActionState(action, {});
  const [clientErrors, setClientErrors] = useState<AuthState["errors"]>({});
  const [visible, setVisible] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const errors = Object.keys(clientErrors ?? {}).length ? clientErrors : state.errors;
  const fields = [
    ...(mode !== "password" ? [{ name: "email" as const, label: "E-mail", type: "email", autocomplete: "email" }] : []),
    ...(mode !== "recover" ? [{ name: "password" as const, label: mode === "password" ? "Nowe hasło" : "Hasło", type: visible ? "text" : "password", autocomplete: mode === "login" ? "current-password" : "new-password" }] : []),
    ...(mode === "register" || mode === "password" ? [{ name: "confirmation" as const, label: "Powtórz hasło", type: visible ? "text" : "password", autocomplete: "new-password" }] : []),
  ];
  return (
    <form ref={formRef} action={formAction} noValidate aria-busy={pending} className="space-y-5" onSubmit={(event) => {
      const result = validateAuth(mode, new FormData(event.currentTarget));
      setClientErrors(result.errors);
      if (!result.valid) {
        event.preventDefault();
        formRef.current?.querySelector<HTMLInputElement>(`[name="${Object.keys(result.errors)[0]}"]`)?.focus();
      }
    }}>
      {state.message && <Alert variant={state.success ? "success" : "destructive"}><AlertDescription>{state.message}</AlertDescription></Alert>}
      {fields.map((field) => <Field key={field.name} data-invalid={Boolean(errors?.[field.name])}>
        <FieldLabel htmlFor={field.name}>{field.label}</FieldLabel>
        <Input id={field.name} name={field.name} type={field.type} autoComplete={field.autocomplete} required maxLength={field.name === "email" ? 254 : 128} minLength={field.name !== "email" && mode !== "login" ? 12 : undefined} aria-invalid={Boolean(errors?.[field.name])} aria-describedby={errors?.[field.name] ? `${field.name}-error` : field.name === "password" && mode !== "login" ? "password-hint" : undefined} className="h-12" />
        {errors?.[field.name] && <FieldError id={`${field.name}-error`}>{errors[field.name]}</FieldError>}
      </Field>)}
      {mode !== "recover" && <Button type="button" variant="ghost" size="sm" aria-pressed={visible} onClick={() => setVisible(!visible)}>
        {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}{visible ? "Ukryj hasło" : "Pokaż hasło"}
      </Button>}
      {(mode === "register" || mode === "password") && <p id="password-hint" className="text-sm text-muted-foreground">Od 12 do 128 znaków. Możesz wkleić hasło z menedżera haseł.</p>}
      <Button type="submit" disabled={pending} className="w-full">{pending && <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" />}{pending ? "Chwila…" : labels[mode]}</Button>
      <nav aria-label="Dostęp do konta" className="flex flex-col gap-3 text-sm">
        {mode !== "login" && <Link href="/logowanie" className="underline underline-offset-4">Masz konto? Zaloguj się</Link>}
        {mode === "login" && <><Link href="/odzyskaj-haslo" className="underline underline-offset-4">Nie pamiętasz hasła?</Link><Link href="/rejestracja" className="underline underline-offset-4">Nie masz konta? Zarejestruj się</Link></>}
      </nav>
    </form>
  );
}
