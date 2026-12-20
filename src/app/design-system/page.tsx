import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isDevelopmentSurface } from "@/lib/development-surface";
import { EnergyCatalog } from "@/features/design-system/energy-catalog";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "ENERGY — Design System / Multisport",
  robots: { index: false, follow: false },
};

export default function DesignSystemPage() {
  if (!isDevelopmentSurface()) notFound();
  return <EnergyCatalog />;
}
