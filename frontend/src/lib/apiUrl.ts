const PUBLIC_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

/**
 * Where the API is, as a full address. A path such as "/api" means the site
 * passes requests on (see next.config.ts), so a browser asks whichever address
 * it opened the site at. The server has no such address and asks the API itself.
 */
export const API_URL = !PUBLIC_URL.startsWith("/")
  ? PUBLIC_URL
  : typeof window === "undefined"
    ? `${process.env.API_ORIGIN ?? "http://localhost:4000"}/api`
    : `${window.location.origin}${PUBLIC_URL}`;
