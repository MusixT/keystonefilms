import { offices, socials } from "@/content/offices";

const socialLabels: Record<keyof typeof socials, string> = {
  vimeo: "Vimeo",
  instagram: "Instagram",
  facebook: "Facebook",
  twitter: "X",
};

export function SiteFooter() {
  return (
    <footer className="border-t border-line pt-12 md:pt-16">
      <div className="grid grid-cols-1 gap-8 px-4 sm:grid-cols-2 md:px-8 lg:grid-cols-4">
        {offices.map((o) => {
          const phone = o.phone ?? o.contacts.find((c) => c.phone)?.phone;
          const email = o.contacts.find((c) => c.email)?.email;
          return (
            <div key={o.id} className="label flex flex-col gap-1.5">
              <a href={`/contact-us/#${o.id}`} className="mb-1 text-paper hover:text-sand">
                {o.city}, {o.country}
              </a>
              {phone && (
                <a href={`tel:${phone.replace(/\s+/g, "")}`} className="text-mute normal-case hover:text-sand">
                  {phone}
                </a>
              )}
              {email && (
                <a href={`mailto:${email}`} className="break-all text-mute normal-case hover:text-sand">
                  {email}
                </a>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-12 flex flex-col gap-4 px-4 sm:flex-row sm:items-center sm:justify-between md:px-8">
        <ul className="label flex flex-wrap gap-x-5 gap-y-2">
          {(Object.keys(socials) as Array<keyof typeof socials>).map((k) => (
            <li key={k}>
              <a href={socials[k]} target="_blank" rel="noopener noreferrer" className="hover:text-sand">
                {socialLabels[k]}
              </a>
            </li>
          ))}
        </ul>
        <p className="label text-mute">© 2026 Keystone Films</p>
      </div>

      {/* Giant wordmark: decorative, the brand name is already in the header logo. */}
      <div aria-hidden className="mt-6 overflow-hidden px-4">
        <p className="footer-wordmark display text-center select-none">Keystone</p>
      </div>
    </footer>
  );
}
