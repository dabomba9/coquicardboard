"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Search, Layers, LayoutGrid, Heart, Library, ChevronDown } from "lucide-react";
import { signOut } from "@/lib/actions/auth";
import { ThemeToggle } from "@/components/theme-toggle";
import { SoundToggle } from "@/components/sound-toggle";
import { CoquiGlyph } from "@/components/coqui-glyph";
import { cn } from "@/lib/utils";

type Item = { href: string; label: string; accent?: boolean };
type Group = { label: string; items: Item[] };

const openSearch = () => window.dispatchEvent(new Event("mj:open-search"));

// Catalogs grouped by player so the bar stays compact.
const GROUPS: Group[] = [
  { label: "Jordan", items: [
    { href: "/mj-hierarchy", label: "MJ Hierarchy" },
    { href: "/vault", label: "Jordan Vault" },
  ] },
  { label: "Kobe", items: [
    { href: "/mamba-hierarchy", label: "Mamba Hierarchy" },
    { href: "/mamba-origins", label: "Mamba Origins" },
    { href: "/kobe-vault", label: "Kobe Vault" },
  ] },
  { label: "Football", items: [
    { href: "/brady-hierarchy", label: "Brady Hierarchy" },
  ] },
  { label: "Baseball", items: [
    { href: "/clemente-vault", label: "Clemente Vault" },
    { href: "/killebrew-vault", label: "Killebrew Vault" },
  ] },
];

const linkCls = (active: boolean, accent?: boolean) =>
  cn(
    "rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors",
    accent
      ? "text-[var(--gold)] hover:bg-[var(--gold)]/10"
      : active
        ? "bg-accent/12 text-accent"
        : "text-muted hover:bg-foreground/5 hover:text-foreground"
  );

const panelCls =
  "rounded-2xl border border-border/45 bg-background/95 p-1.5 shadow-[0_12px_34px_-12px_rgba(0,0,0,0.40)] backdrop-blur-xl";

const menuItemCls = (active: boolean, accent?: boolean) =>
  cn(
    "block rounded-xl px-3 py-2 text-sm font-medium transition-colors",
    accent
      ? "text-[var(--gold)] hover:bg-[var(--gold)]/10"
      : active
        ? "bg-accent/12 text-accent"
        : "text-muted hover:bg-foreground/5 hover:text-foreground"
  );

/** Close on outside click and Escape — shared by both menus in this bar. */
function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) close(); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onKey); };
  }, [open, close]);
  return ref;
}

// Desktop dropdown for a group of catalog links. Opens on hover + click.
function NavMenu({ group, pathname }: { group: Group; pathname: string }) {
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));
  const groupActive = group.items.some((i) => i.href === pathname);

  return (
    <div ref={ref} className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(linkCls(groupActive), "inline-flex items-center gap-1")}
      >
        {group.label}
        <ChevronDown size={14} className={cn("transition-transform", open && "rotate-180")} aria-hidden="true" />
      </button>
      {open && (
        // pt-1.5 (not mt) keeps a visual gap that's still inside the hover area, so
        // moving from the trigger to a link doesn't fire onMouseLeave + close first.
        <div className="absolute left-0 top-full z-20 pt-1.5">
          <div role="menu" className={cn(panelCls, "min-w-44")}>
            {group.items.map((i) => (
              <Link
                key={i.href}
                href={i.href}
                role="menuitem"
                onClick={() => setOpen(false)}
                className={menuItemCls(pathname === i.href)}
              >
                {i.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Everything to do with *your* account, behind one trigger.
 *
 * These links used to sit inline — My Collection, Insights, Want List, Admin,
 * Settings and Sign out, six items and ~495px — and the bar handled the crowding
 * by revealing itself one breakpoint later per tier of user: lg for visitors, xl
 * signed in, 2xl for admins. 2xl is the last rung Tailwind has, and an admin
 * still overflowed it: measured on a 1728px viewport, the right-hand block ran
 * 31px past the pill's content box and Sign out spilled over the border itself.
 * There was no wider breakpoint left to buy, so the items had to leave the row
 * instead. Click-only (not hover like the catalog menus) because Sign out lives
 * in here and a menu that opens itself under the pointer is a menu you misclick.
 */
function AccountMenu({
  email,
  links,
  pathname,
}: {
  email: string | null;
  links: Item[];
  pathname: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));
  const initial = (email?.trim()[0] ?? "?").toUpperCase();
  const active = links.some((l) => l.href === pathname) || pathname === "/settings";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Your account"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "inline-flex h-9 items-center gap-1.5 rounded-full border py-1 pl-1 pr-2 transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          open || active
            ? "border-accent/45 bg-accent/10"
            : "border-border/60 hover:border-border hover:bg-foreground/5"
        )}
      >
        <span
          className="flex h-7 w-7 items-center justify-center rounded-full bg-accent/15 font-data text-[12px] font-semibold text-accent"
          aria-hidden="true"
        >
          {initial}
        </span>
        <ChevronDown size={14} className={cn("text-muted transition-transform", open && "rotate-180")} aria-hidden="true" />
      </button>

      {open && (
        <div className="absolute right-0 top-full z-20 pt-1.5">
          <div role="menu" className={cn(panelCls, "min-w-56")}>
            {email && (
              <div className="truncate px-3 pb-1.5 pt-1 font-sans text-[11px] text-muted" title={email}>
                {email}
              </div>
            )}
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                role="menuitem"
                onClick={() => setOpen(false)}
                className={menuItemCls(pathname === l.href, l.accent)}
              >
                {l.label}
              </Link>
            ))}
            <div className="my-1.5 h-px bg-border/40" aria-hidden="true" />
            <Link
              href="/settings"
              role="menuitem"
              onClick={() => setOpen(false)}
              className={menuItemCls(pathname === "/settings")}
            >
              Settings
            </Link>
            <form action={signOut}>
              <button
                type="submit"
                role="menuitem"
                className="block w-full rounded-xl px-3 py-2 text-left text-sm font-medium text-muted transition-colors hover:bg-foreground/5 hover:text-foreground"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function NavBar({
  authed,
  admin,
  email = null,
}: {
  authed: boolean;
  admin: boolean;
  email?: string | null;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // One breakpoint for everyone now. With the account links behind a single
  // trigger the row is the same width whether you're signed out, signed in or an
  // admin, so it no longer has to be rationed per tier.
  const authedLinks: Item[] = authed
    ? [
        { href: "/collection", label: "My Collection" },
        { href: "/analytics", label: "Insights" },
        { href: "/want-list", label: "Want List" },
      ]
    : [];
  const adminLinks: Item[] = admin ? [{ href: "/admin/images", label: "Admin", accent: true }] : [];

  // MJ Numbered is the owner's own checklist, so it only exists for admins — and
  // it belongs INSIDE the Jordan dropdown, where the other Jordan catalogs are,
  // rather than as another top-level link.
  const groups: Group[] = admin
    ? GROUPS.map((g) =>
        g.label === "Jordan"
          ? { ...g, items: [...g.items, { href: "/mj-numbered", label: "MJ Numbered" }] }
          : g
      )
    : GROUPS;

  return (
    <header className="font-modern fixed inset-x-0 top-0 z-30 px-3 pt-3 sm:px-4">
      <nav className="mx-auto flex h-16 max-w-7xl items-center gap-3 rounded-full border border-border/45 bg-background/65 px-3 shadow-[0_8px_30px_-12px_rgba(0,0,0,0.30)] backdrop-blur-xl sm:px-5 2xl:max-w-[1400px]">

        {/* Brand */}
        {/* shrink-0/nowrap: the brand is the first thing flexbox squeezes, and it
            wrapped to two lines before the bar overflowed visibly. */}
        <Link href="/" className="flex shrink-0 items-center gap-2 whitespace-nowrap text-[15px] font-semibold tracking-tight" onClick={() => setOpen(false)}>
          <CoquiGlyph size={22} className="text-accent" aria-label="" />
          <span><span className="text-accent">Coqui</span> Cardboard</span>
        </Link>

        {/* Desktop nav — catalogs only. Account links live in the account menu. */}
        <div className="ml-3 hidden items-center gap-1 lg:flex">
          {groups.map((g) => <NavMenu key={g.label} group={g} pathname={pathname} />)}
          <Link href="/guides" className={linkCls(pathname === "/guides")}>Guides</Link>
        </div>

        {/* Right actions */}
        <div className="ml-auto flex min-w-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            aria-label="Search cards (⌘K)"
            onClick={openSearch}
            className="hidden h-9 w-52 items-center gap-2 rounded-full border border-border/60 bg-foreground/[0.03] px-3.5 text-sm text-muted transition-colors hover:border-border hover:bg-foreground/5 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:inline-flex xl:w-56"
          >
            <Search size={15} className="shrink-0" />
            {/* nowrap: at the lg width the label alone wrapped to two lines and
                pushed the pill out of shape. The ⌘K hint is the first thing to
                go when there isn't room for both. */}
            <span className="whitespace-nowrap">Search cards…</span>
            <kbd className="ml-auto hidden rounded-md border border-border/60 bg-foreground/5 px-1.5 py-0.5 text-[10px] font-medium leading-none xl:inline-block">⌘K</kbd>
          </button>

          <SoundToggle />
          <ThemeToggle />

          <div className="hidden items-center gap-2 lg:flex">
            {authed ? (
              <AccountMenu email={email} links={[...authedLinks, ...adminLinks]} pathname={pathname} />
            ) : (
              <Link href="/login" className="signin-slot rounded-full bg-accent px-4 py-1.5 text-sm font-semibold whitespace-nowrap text-black transition hover:brightness-105">Sign in</Link>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            type="button"
            aria-label="Menu"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-foreground/5 hover:text-foreground lg:hidden"
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </nav>

      {/* Mobile drawer — grouped vertically */}
      {open && (
        <div className="mx-auto mt-2 max-w-5xl rounded-2xl border border-border/40 bg-background/90 px-4 py-3 shadow-[0_10px_34px_-12px_rgba(0,0,0,0.40)] backdrop-blur-xl lg:hidden">
          <div className="flex flex-col gap-1">
            {groups.map((g) => (
              <div key={g.label} className="mb-1">
                <div className="px-3 pb-1 pt-2 font-sans text-[10px] uppercase tracking-wide text-muted">{g.label}</div>
                {g.items.map((i) => (
                  <Link key={i.href} href={i.href} onClick={() => setOpen(false)} className={linkCls(pathname === i.href)}>{i.label}</Link>
                ))}
              </div>
            ))}
            <Link href="/guides" onClick={() => setOpen(false)} className={linkCls(pathname === "/guides")}>Guides</Link>
            {[...authedLinks, ...adminLinks].map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className={linkCls(pathname === l.href, l.accent)}>{l.label}</Link>
            ))}
            <div className="mt-2 border-t border-border/40 pt-3">
              {authed ? (
                <div className="flex flex-col gap-2">
                  {email && <p className="truncate px-3 text-[11px] text-muted">{email}</p>}
                  <Link href="/settings" onClick={() => setOpen(false)} className="rounded-full px-3 py-1.5 text-sm font-medium text-muted hover:bg-foreground/5 hover:text-foreground">Settings</Link>
                  <form action={signOut}>
                    <button className="w-full rounded-full border border-border/60 px-4 py-2 text-sm font-medium hover:bg-foreground/5">Sign out</button>
                  </form>
                </div>
              ) : (
                <Link href="/login" onClick={() => setOpen(false)} className="signin-slot block rounded-full bg-accent px-4 py-2 text-center text-sm font-semibold text-black hover:brightness-105">Sign in</Link>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile bottom nav (glassy) */}
      <div id="mobile-bottom-nav" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-border/40 bg-background/80 backdrop-blur-xl lg:hidden">
        {[
          { href: "/mj-hierarchy", label: "Cards", Icon: Layers, show: true },
          { href: "/vault", label: "Vault", Icon: Library, show: true },
          { href: "/collection", label: "Mine", Icon: LayoutGrid, show: authed },
          { href: "/want-list", label: "Want", Icon: Heart, show: authed },
        ].filter((x) => x.show).map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
              pathname === href ? "text-accent" : "text-muted"
            )}
          >
            <Icon size={18} />{label}
          </Link>
        ))}
        <button
          onClick={openSearch}
          className="flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          aria-label="Search"
        >
          <Search size={18} />Search
        </button>
      </div>
    </header>
  );
}
