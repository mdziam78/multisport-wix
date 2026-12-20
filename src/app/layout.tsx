import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Multisport",
  description: "Prosty generator stron one-page dla mikroprzedsiębiorców.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pl">
      <body>{children}</body>
    </html>
  );
}
