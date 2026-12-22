import type { SiteDocument } from "./types";

export class SiteError extends Error {
  public readonly kind: "invalid" | "conflict" | "not_found" | "unauthorized" | "unavailable";
  constructor(kind: SiteError["kind"]) {
    const messages = {
      invalid: "Nieprawidłowe dane strony.",
      conflict: "Strona została zmieniona. Pobierz aktualną wersję i spróbuj ponownie.",
      not_found: "Nie znaleziono strony lub publikacji.",
      unauthorized: "Zaloguj się na potwierdzone konto.",
      unavailable: "Operacja jest teraz niedostępna. Spróbuj ponownie później.",
    };
    super(messages[kind]);
    this.kind = kind;
    this.name = "SiteError";
  }
}
export function uuid(value: unknown): asserts value is string {
  if (typeof value !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) throw new SiteError("invalid");
}
export function revision(value: unknown): asserts value is number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 1) throw new SiteError("invalid");
}
export function document(value: unknown, version: unknown): asserts value is SiteDocument {
  if (version !== 1 || typeof value !== "object" || value === null || Array.isArray(value)) throw new SiteError("invalid");
  // Budget below PostgreSQL's jsonb::text representation; DB is authoritative
  // (it includes normalization spaces and performs the exact 256 KiB check).
  const seen = new WeakSet<object>();
  function visit(item: unknown, depth: number): void {
    if (depth > 64) throw new SiteError("invalid");
    if (item === null || typeof item === "boolean" || typeof item === "string") return;
    if (typeof item === "number" && Number.isFinite(item)) return;
    if (typeof item !== "object" || seen.has(item)) throw new SiteError("invalid");
    seen.add(item);
    if (Array.isArray(item)) item.forEach((v) => visit(v, depth + 1));
    else {
      const prototype = Object.getPrototypeOf(item);
      if (prototype !== Object.prototype && prototype !== null) throw new SiteError("invalid");
      Object.values(item).forEach((v) => visit(v, depth + 1));
    }
    seen.delete(item);
  }
  visit(value, 0);
  if (new TextEncoder().encode(JSON.stringify(value)).length > 262144) throw new SiteError("invalid");
}
export function databaseError(error: { code?: string } | null): void {
  if (!error) return;
  if (error.code === "42501") throw new SiteError("unauthorized");
  if (error.code === "P0002") throw new SiteError("not_found");
  if (error.code === "40001" || error.code === "23505") throw new SiteError("conflict");
  if (["22023", "23514", "23502", "22P02", "22003"].includes(error.code ?? "")) throw new SiteError("invalid");
  throw new SiteError("unavailable");
}
