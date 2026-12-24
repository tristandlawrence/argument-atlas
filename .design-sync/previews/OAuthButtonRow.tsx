import { OAuthButtonRow } from "frontend";

// Provider availability comes from a live /auth-info/providers fetch — with
// no backend reachable in a preview environment it falls back to every
// provider disabled ("SOON"), which is the real, honest default state.
export function Default() {
  return <OAuthButtonRow />;
}
