import Link from "next/link";
import { creator, policyLinks, siteTitle } from "./site";

export default function Footer() {
  return (
    <footer className="relative z-10 w-full border-t border-border px-6 py-8 text-center text-sm text-muted">
      <nav aria-label="정책" className="mb-3 flex justify-center gap-5">
        {policyLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="font-semibold text-foreground transition-colors hover:text-accent"
          >
            {link.label}
          </Link>
        ))}
      </nav>
      <p>
        제작자: {creator.name}
        <span className="mx-2" aria-hidden>
          ·
        </span>
        메일:{" "}
        <a
          href={`mailto:${creator.email}`}
          className="underline-offset-4 transition-colors hover:text-accent hover:underline"
        >
          {creator.email}
        </a>
      </p>
      <p className="mt-2">© 2026 {siteTitle}</p>
    </footer>
  );
}
