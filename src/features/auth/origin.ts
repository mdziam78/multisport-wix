import "server-only";
import { headers } from "next/headers";

export const previewOrigin = "https://multisport-wix-preview.mdziam.workers.dev";
export const localOrigin = "http://localhost:3000";

// Never construct an email redirect from Host or a user-supplied return URL.
export async function actionOrigin() {
  const origin = (await headers()).get("origin");
  const expected = process.env.APP_ENV === "preview" ? previewOrigin : localOrigin;
  if (origin !== expected) throw new Error("Niedozwolone źródło żądania.");
  return expected;
}
