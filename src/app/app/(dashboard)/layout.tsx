import { requireIdentity } from "@/features/auth/identity";
import { DashboardShell } from "@/features/dashboard/shell";
export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireIdentity();
  return <DashboardShell email={user.email}>{children}</DashboardShell>;
}
