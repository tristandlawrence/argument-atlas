// Custom entry point for design-sync only — never used by the live app
// (which enters via src/app/*, Next.js's own router). frontend/ has no
// library build (`main`/`module`/`exports`), so design-sync needs a real
// entry file to point --entry at; this also lets the process-env polyfill
// run before any component's top-level code (see process-polyfill.ts —
// import order here matters, must stay first).
import "./src/design-sync-shims/process-polyfill";

export * from "./src/components/AuthNavItem";
export * from "./src/components/ClassificationBadge";
export * from "./src/components/ConnectionRowList";
export * from "./src/components/ContestedBanner";
export * from "./src/components/EditPanel";
export * from "./src/components/HoverCard";
export * from "./src/components/OAuthButtonRow";
export * from "./src/components/PostcodeElectorateField";
export * from "./src/components/RateClaim";
export * from "./src/components/ScoreBar";
export * from "./src/components/SiteHeader";
export * from "./src/components/StrengthBar";
export * from "./src/components/Term";
export * from "./src/components/ThemeToggle";
export * from "./src/components/TwoAxisPlot";
