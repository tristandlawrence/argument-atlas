import { OAuthButtonRow } from "frontend";

// Provider availability comes from a live /auth-info/providers fetch — with
// no backend reachable in a preview environment it renders nothing, which is
// also what readers see until a provider is switched on.
export function Default() {
  return <OAuthButtonRow />;
}
