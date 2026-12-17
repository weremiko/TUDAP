// Return URLs are local destinations, never arbitrary user-supplied URLs.
const destinations = [
  "/cevirici",
  "/en/transcriber",
  "/admin/anasayfa",
  "/admin/ziyaretci-istatistikleri",
  "/admin/keynote",
  "/admin/keynote/giris",
  "/admin/bakim",
  "/admin/blog/yeni",
] as const
export type Destination = (typeof destinations)[number] | "/"
export function destination(value: unknown): Destination {
  return destinations.find((path) => path === value) ?? "/"
}
export function accountUrl(mode: "sign-in" | "sign-up", path: Destination) {
  return "/" + mode + (path === "/" ? "" : "?callbackUrl=" + path)
}
