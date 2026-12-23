"use client";
import { Button } from "@/components/ui/button";
export default function DashboardError({ reset }: { reset: () => void }) {
  return <section role="alert" className="rounded-lg border border-border bg-card p-6">
    <h1 className="text-2xl font-bold">Nie udało się wczytać pulpitu</h1>
    <p className="my-4 text-muted-foreground">Spróbuj ponownie. Twoje dane nie zostały zmienione.</p>
    <Button onClick={reset}>Spróbuj ponownie</Button>
  </section>;
}
