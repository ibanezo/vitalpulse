import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="border-b border-border bg-background">
      <div className="mx-auto flex h-18 max-w-[1120px] items-center justify-between gap-6 px-6">
        <Link
          href="/"
          className="flex min-h-11 items-center font-heading text-[1.625rem] font-medium tracking-[-0.01em] text-foreground no-underline"
        >
          VitalPulse
        </Link>
        <nav aria-label="Main">
          <Link
            href="/"
            className="flex min-h-11 items-center px-2 font-semibold text-ink-2 no-underline transition-colors duration-150 hover:text-foreground"
          >
            Dashboard
          </Link>
        </nav>
      </div>
    </header>
  );
}
