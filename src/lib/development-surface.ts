import "server-only";

export function isDevelopmentSurface() {
  return (
    process.env.NODE_ENV === "development" || process.env.APP_ENV === "preview"
  );
}
