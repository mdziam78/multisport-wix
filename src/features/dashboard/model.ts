import type { OwnedSite, PublicPublication } from "@/features/sites/types";

// Compare JSON structure independently of key order, without mutating state.
function normalized(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(normalized).join(",")}]`;
  if (value !== null && typeof value === "object") {
    return `{${Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${JSON.stringify(k)}:${normalized(v)}`).join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}
export function siteSummary(owned: OwnedSite, publication: PublicPublication | null) {
  const business = owned.draft.payload.business;
  const name = business && !Array.isArray(business) && typeof business === "object" && typeof business.name === "string" && business.name.trim()
    ? business.name : "Nazwa nieuzupełniona";
  return {
    name,
    status: !owned.site.active_publication_id ? "Wersja robocza"
      : publication?.id !== owned.site.active_publication_id ? "Nie udało się potwierdzić publikacji"
      : normalized(owned.draft.payload) === normalized(publication.payload) ? "Opublikowana"
      : "Opublikowana z nieopublikowanymi zmianami",
  };
}
export function dashboardDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Data niedostępna";
  return new Intl.DateTimeFormat("pl-PL", { dateStyle: "long", timeZone: "Europe/Warsaw" }).format(date);
}
