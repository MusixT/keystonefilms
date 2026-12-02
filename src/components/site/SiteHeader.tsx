"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/Logo";
import { OfficeClocks } from "@/components/OfficeClocks";
import { BracketLink } from "@/components/BracketLink";
import { socials } from "@/content/offices";
import { isActive, menuNav, primaryNav } from "./nav";
import { setScrollLocked } from "./SmoothScroll";

const socialLabels: Record<keyof typeof socials, string> = {
  vimeo: "Vimeo",
  instagram: "Instagram",
  facebook: "Facebook",
  twitter: "X",
};

/**
 * Fixed header. Transparent over a page's `[data-hero]` element (or the very top of the page),
 * solid ink once scrolled past it. Below md it collapses to Logo + `[ MENU ]` with a full-screen menu.
 */
export function SiteHeader() {
  const pathname = usePathname();
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  // Solid once the hero has scrolled under the header.
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const hero = document.querySelector<HTMLElement>("[data-hero]");
      const headerH = headerRef.current?.offsetHeight ?? 64;
      const threshold = hero ? hero.getBoundingClientRect().bottom - headerH : 8 - window.scrollY;
      setSolid(threshold <= 0);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pathname]);

  // Menu: scroll lock, Esc to close, focus trap, focus return.
  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    const opener = menuButtonRef.current;
    setScrollLocked(true);
    const focusables = () => Array.from(dialog?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])") ?? []);
    focusables()[0]?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        return;
      }
      if (e.key !== "Tab") return;
      const items = focusables();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    const closeIfDesktop = () => {
      if (window.matchMedia("(min-width: 768px)").matches) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", closeIfDesktop);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", closeIfDesktop);
      setScrollLocked(false);
      opener?.focus();
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <>
      <header
        ref={headerRef}
        data-solid={solid || undefined}
        className="site-header fixed inset-x-0 top-0 z-50 transition-colors duration-300"
      >
        <div className="mx-auto flex h-16 items-center justify-between gap-6 px-4 md:h-[72px] md:px-8">
          {/* On the home page the logo is the page's H1: real text, styled as the wordmark. */}
          {pathname === "/" ? (
            <h1 className="relative z-10 text-[22px] md:text-[26px]">
              <Link href="/" aria-label="Keystone Films, home">
                {/* Text content reads "Keystone Films": the wordmark's "Keystone" plus this. */}
                <Logo />
                <span className="sr-only"> Films</span>
              </Link>
            </h1>
          ) : (
            <Link href="/" aria-label="Keystone Films, home" className="relative z-10 text-[22px] md:text-[26px]">
              <Logo />
            </Link>
          )}

          <OfficeClocks compact className="hidden lg:flex" />

          <nav aria-label="Main" className="hidden md:block">
            <ul className="flex items-center gap-5">
              {primaryNav.map((item) => (
                <li key={item.href}>
                  <BracketLink href={item.href} active={isActive(pathname, item.match)}>
                    {item.label}
                  </BracketLink>
                </li>
              ))}
            </ul>
          </nav>

          <button
            ref={menuButtonRef}
            type="button"
            className="label -mr-2 p-2 md:hidden"
            aria-expanded={open}
            aria-controls="site-menu"
            aria-haspopup="dialog"
            onClick={() => setOpen(true)}
          >
            [ Menu ]
          </button>
        </div>
      </header>

      <div
        id="site-menu"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        hidden={!open}
        data-open={open || undefined}
        className="site-menu fixed inset-0 z-[60] flex flex-col bg-ink md:hidden"
      >
        <div className="flex h-16 shrink-0 items-center justify-between px-4">
          <Link href="/" onClick={close} aria-label="Keystone Films, home" className="text-[22px]">
            <Logo />
          </Link>
          <button type="button" className="label -mr-2 p-2" onClick={close}>
            [ Close ]
          </button>
        </div>

        <nav aria-label="Menu" className="flex flex-1 flex-col justify-center px-4">
          <ul className="flex flex-col gap-1">
            {menuNav.map((item, i) => (
              <li key={item.href} className="site-menu__item" style={{ "--i": i } as React.CSSProperties}>
                <Link
                  href={item.href}
                  onClick={close}
                  aria-current={pathname === item.href ? "page" : undefined}
                  className="display block py-1 text-[clamp(3.5rem,17vw,6rem)] transition-colors hover:text-sand aria-[current=page]:text-sand"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div
          className="site-menu__item flex flex-col gap-5 border-t border-line px-4 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
          style={{ "--i": menuNav.length } as React.CSSProperties}
        >
          <OfficeClocks className="flex-wrap gap-x-5 gap-y-2" />
          <ul className="label flex flex-wrap gap-x-5 gap-y-2 text-mute">
            {(Object.keys(socials) as Array<keyof typeof socials>).map((k) => (
              <li key={k}>
                <a href={socials[k]} target="_blank" rel="noopener noreferrer" className="hover:text-sand">
                  {socialLabels[k]}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
