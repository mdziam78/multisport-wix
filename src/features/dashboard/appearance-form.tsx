"use client";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { saveAppearance } from "./appearance-action";
import { availableTemplates, powerPalettes, balancePalettes, elitePalettes, isAppearance } from "@/page-engine/appearance.mjs";

export function AppearanceForm({ revision, current }: { revision: number; current: { variant: string; color: string } | null }) {
  const [state, action, pending] = useActionState(saveAppearance, { status: "idle" });
  const [variant, setVariant] = useState(current && isAppearance(current.variant, current.color) ? current.variant : "");
  const [color, setColor] = useState(current && isAppearance(current.variant, current.color) ? current.color : "lime");
  const palettes = variant === "elite" ? elitePalettes : variant === "balance" ? balancePalettes : powerPalettes;
  const dirty = Boolean(variant) && (variant !== current?.variant || color !== current?.color);
  return <form action={action} className="mt-4 space-y-4">
    <input type="hidden" name="revision" value={revision} />
    <fieldset disabled={pending} className="min-w-0 space-y-4">
      <legend className="sr-only">Ustawienia wyglądu wersji roboczej</legend>
      <div><label htmlFor="power-template" className="mb-2 block text-sm font-semibold">Szablon</label>
        <select id="power-template" name="variant" required value={variant} onChange={event => { setVariant(event.target.value); setColor(availableTemplates.find(t => t.id === event.target.value)?.defaultPalette ?? "lime"); }} className="min-h-11 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <option value="" disabled>Wybierz szablon</option>{availableTemplates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <p className="mt-2 text-sm text-muted-foreground">Dostępne szablony: POWER, BALANCE i ELITE.</p>
      </div>
      <fieldset disabled={!variant} className="min-w-0"><legend className="mb-2 text-sm font-semibold">Kolorystyka</legend><div className="flex flex-wrap gap-2">
        {Object.entries(palettes).map(([id, palette]) => <label key={id} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring">
          <input type="radio" name="color" value={id} checked={color === id} onChange={() => setColor(id)} className="size-4 accent-foreground" />
          <span aria-hidden="true" style={{ backgroundColor: palette.accent }} className="size-4 rounded-full border border-border" />{palette.name}
        </label>)}
      </div></fieldset>
    </fieldset>
    <p className="text-sm text-muted-foreground">Zmiana dotyczy tylko wersji roboczej. Nie publikuje strony i nie zmienia jej treści.</p>
    {dirty && <p role="status" className="text-sm font-semibold">Niezapisane ustawienia. Zapisz wygląd, aby zaktualizować podgląd.</p>}
    {state.message && !(state.status === "saved" && dirty) && <p role={state.status === "error" || state.status === "conflict" ? "alert" : "status"} className="text-sm">{state.message}</p>}
    {state.status === "conflict" && <a className="block text-sm font-semibold underline underline-offset-4" href="/app">Odśwież dane strony</a>}
    <Button type="submit" disabled={pending || !dirty}>{pending ? "Zapisuję…" : "Zapisz wygląd"}</Button>
  </form>;
}
