import "@fontsource-variable/manrope";

export default function DesignSystemLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="energy energy-shell">{children}</div>;
}
