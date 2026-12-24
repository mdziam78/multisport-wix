"use server";
import { revalidatePath } from "next/cache";
import { requireIdentity } from "@/features/auth/identity";
import { actionOrigin } from "@/features/auth/origin";
import { getOwnedSite, saveDraft } from "@/features/sites/server";
import { SiteError } from "@/features/sites/validation";
import { isAppearance } from "@/page-engine/appearance.mjs";

export type AppearanceState = { status: "idle" | "saved" | "error" | "conflict"; message?: string };
export async function saveAppearance(_previous: AppearanceState, form: FormData): Promise<AppearanceState> {
  await requireIdentity(false);
  await actionOrigin();
  const invalid = { status: "error" as const, message: "Wybierz dostępny szablon i kolorystykę." };
  if ([...form.keys()].some(k => !["variant", "color", "revision"].includes(k) && !k.startsWith("$ACTION_"))) return invalid;
  if (["variant", "color", "revision"].some(k => form.getAll(k).length !== 1)) return invalid;
  const variant = form.get("variant"), color = form.get("color"), rawRevision = form.get("revision");
  if (typeof variant !== "string" || typeof color !== "string" || !isAppearance(variant, color) || typeof rawRevision !== "string" || !/^[1-9]\d*$/.test(rawRevision) || !Number.isSafeInteger(Number(rawRevision))) return invalid;
  try {
    const owned = await getOwnedSite();
    if (!owned) return { status: "error", message: "Nie masz jeszcze strony. Nie zapisano ustawień." };
    // Only the stored owner's document is used. No payload/site/owner id comes
    // from the form. Existing RPC performs atomic revision checking under RLS.
    await saveDraft(owned.site.id, Number(rawRevision), { ...owned.draft.payload, appearance: { variant, color } });
    revalidatePath("/app", "page");
    revalidatePath("/app/miniatura");
    revalidatePath("/app/podglad");
    return { status: "saved", message: "Zapisano wygląd wersji roboczej. Publikacja nie została zmieniona." };
  } catch (error) {
    if (error instanceof SiteError) return { status: error.kind === "conflict" ? "conflict" : "error", message: error.message };
    throw error;
  }
}
