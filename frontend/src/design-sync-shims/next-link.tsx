// Shim for next/link, used only by the design-sync bundle (frontend/tsconfig.design-sync.json
// aliases "next/link" here). Never imported by the live app.
//
// Next's real Link internally reaches into next/dist/client/* utilities that
// reference the Node `process` global, which doesn't exist outside a Next.js
// build — importing it crashes the whole synced bundle (see
// .design-sync/NOTES.md). Every real usage in this repo is a plain string
// `href`, so a bare anchor is behaviorally equivalent for preview purposes.
import type { AnchorHTMLAttributes, ReactNode } from "react";

type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  children?: ReactNode;
};

export default function Link({ href, children, ...rest }: LinkProps) {
  return (
    <a href={href} {...rest}>
      {children}
    </a>
  );
}
