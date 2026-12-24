import { AuthNavItem } from "frontend";

// AuthNavItem reads its session from a live better-auth client (nanostores
// atom + fetch) — there's no static way to force a "signed in" render
// without mocking that client, so this preview shows the real default
// (signed-out) behavior rather than an invented state.
export function Default() {
  return <AuthNavItem />;
}
