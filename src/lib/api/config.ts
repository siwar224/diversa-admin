export function readApiOrigin(value = "http://127.0.0.1:4000"): string {
  const origin = URL.parse(value);

  if (
    !origin ||
    !["http:", "https:"].includes(origin.protocol) ||
    origin.username ||
    origin.password ||
    origin.pathname !== "/" ||
    origin.search ||
    origin.hash
  ) {
    throw new Error("API_INTERNAL_URL must be an HTTP(S) origin.");
  }

  return origin.origin;
}
