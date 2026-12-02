export const primaryNav = [
  { href: "/commercials/", label: "Works", match: ["/commercials/", "/feature-films/", "/works/"] },
  { href: "/about/", label: "About", match: ["/about/"] },
  { href: "/contact-us/", label: "Contact", match: ["/contact-us/"] },
];

export const menuNav = [
  { href: "/commercials/", label: "Works" },
  { href: "/feature-films/", label: "Feature films" },
  { href: "/about/", label: "About" },
  { href: "/contact-us/", label: "Contact" },
];

export function isActive(pathname: string, match: string[]) {
  return match.some((m) => pathname === m || (m === "/works/" && pathname.startsWith("/works/")));
}
